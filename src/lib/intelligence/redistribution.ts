import {
  ConsumptionRecord,
  ExpiryRiskItem,
  Facility,
  InventoryBatch,
  Medicine,
  StockoutForecast,
  TransferProposal,
} from "@/types/supply-chain";

/**
 * Haversine distance in kilometers between two facilities.
 */
export function calculateDistanceKm(a: Facility, b: Facility): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.location.lat - a.location.lat);
  const dLng = toRad(b.location.lng - a.location.lng);
  const lat1 = toRad(a.location.lat);
  const lat2 = toRad(b.location.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(1));
}

/**
 * Matches surplus/near-expiry inventory with deficit facilities while respecting
 * expiry windows and transport/cold-chain constraints using O(1) Map lookups.
 */
export function generateTransferProposals(
  facilities: Facility[],
  medicines: Medicine[],
  batches: InventoryBatch[],
  forecasts: StockoutForecast[],
  expiryRisks: ExpiryRiskItem[],
  consumption: ConsumptionRecord[],
  currentDay = 0
): TransferProposal[] {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const medicineMap = new Map(medicines.map((m) => [m.id, m]));
  const forecastMap = new Map(
    forecasts.map((f) => [`${f.facilityId}:${f.medicineId}`, f])
  );
  const expiryMap = new Map(expiryRisks.map((e) => [e.batchId, e]));
  const consumptionMap = new Map(
    consumption.map((c) => [`${c.facilityId}:${c.medicineId}`, c])
  );

  // Pre-group valid batches by medicineId sorted FEFO (earliest expiry first)
  const batchesByMedicine = new Map<string, InventoryBatch[]>();
  for (const b of batches) {
    if (b.quantity > 0 && b.expiryDaysFromStart - currentDay > 3) {
      const list = batchesByMedicine.get(b.medicineId) ?? [];
      list.push(b);
      batchesByMedicine.set(b.medicineId, list);
    }
  }
  for (const list of batchesByMedicine.values()) {
    list.sort((a, b) => a.expiryDaysFromStart - b.expiryDaysFromStart);
  }

  const proposals: TransferProposal[] = [];

  for (const deficit of forecasts) {
    if (deficit.severity !== "Critical" && deficit.severity !== "Warning") {
      continue;
    }

    const targetFacility = facilityMap.get(deficit.facilityId);
    const medicine = medicineMap.get(deficit.medicineId);
    if (!targetFacility || !medicine) continue;

    const desiredCoverageDays = medicine.minSafetyDays + 7;
    const neededUnits = Math.max(
      1,
      Math.ceil(
        desiredCoverageDays * deficit.projectedDailyUsage - deficit.totalStock
      )
    );

    const candidateBatches = batchesByMedicine.get(medicine.id) ?? [];

    for (const batch of candidateBatches) {
      if (batch.facilityId === targetFacility.id) continue;

      const sourceFacility = facilityMap.get(batch.facilityId);
      if (!sourceFacility) continue;

      const sourceForecast = forecastMap.get(
        `${sourceFacility.id}:${medicine.id}`
      );
      if (
        !sourceForecast ||
        sourceForecast.daysUntilStockout <= medicine.minSafetyDays + 3
      ) {
        continue;
      }

      const coldChainCompatible =
        medicine.storageRequirement !== "Cold-Chain" ||
        (sourceFacility.coldChainSupported &&
          targetFacility.coldChainSupported);

      if (!coldChainCompatible) continue;

      const sourceSafetyUnits = Math.ceil(
        sourceForecast.projectedDailyUsage * (medicine.minSafetyDays + 3)
      );
      const maxSourceSurplus = Math.max(
        0,
        sourceForecast.totalStock - sourceSafetyUnits
      );
      const transferQty = Math.min(
        neededUnits,
        batch.quantity,
        maxSourceSurplus
      );
      if (transferQty <= 0) continue;

      const distanceKm = calculateDistanceKm(sourceFacility, targetFacility);
      const transitHours = Number((distanceKm / 35 + 0.5).toFixed(1));

      const expiryItem = expiryMap.get(batch.id);
      const expirySavedUnits = expiryItem
        ? Math.min(transferQty, expiryItem.atRiskWasteUnits)
        : 0;

      const coverageGainDays = Number(
        (transferQty / Math.max(0.5, deficit.projectedDailyUsage)).toFixed(1)
      );

      const targetConsumption = consumptionMap.get(
        `${targetFacility.id}:${medicine.id}`
      );
      const trendNote =
        targetConsumption?.trendFactor === "spike"
          ? "demand spike"
          : targetConsumption?.trendFactor === "rising"
            ? "rising demand"
            : "low safety buffer";

      proposals.push({
        id: `tr-${sourceFacility.id}-${targetFacility.id}-${medicine.id}`,
        fromFacilityId: sourceFacility.id,
        toFacilityId: targetFacility.id,
        medicineId: medicine.id,
        batchId: batch.id,
        quantity: transferQty,
        distanceKm,
        transitHours,
        coldChainCompatible,
        reason: `${targetFacility.shortCode} faces stockout in ${deficit.daysUntilStockout}d (${trendNote}). ${sourceFacility.shortCode} holds surplus stock${expirySavedUnits > 0 ? ` with ${expirySavedUnits} units at expiry risk` : ""}.`,
        expirySavedUnits,
        coverageGainDays,
        status: "Pending",
      });

      break;
    }
  }

  return proposals.sort(
    (a, b) =>
      b.expirySavedUnits - a.expirySavedUnits ||
      b.coverageGainDays - a.coverageGainDays
  );
}

export interface NearestStockMatch {
  facility: Facility;
  availableUnits: number;
  distanceKm: number;
  transitHours: number;
  coldChainCompatible: boolean;
  earliestExpiryDays: number;
}

/**
 * Emergency Patient Triage: locates the nearest healthcare facilities holding
 * usable stock for a medicine when a requesting facility faces an urgent need.
 */
export function findNearestAvailableStock(
  requestingFacilityId: string,
  medicineId: string,
  facilities: Facility[],
  medicines: Medicine[],
  batches: InventoryBatch[],
  currentDay = 0
): NearestStockMatch[] {
  const target = facilities.find((f) => f.id === requestingFacilityId);
  const medicine = medicines.find((m) => m.id === medicineId);
  if (!target || !medicine) return [];

  // Aggregate available units and earliest expiry per facility in a single pass
  const stockByFacility = new Map<
    string,
    { units: number; earliestExpiry: number }
  >();
  for (const b of batches) {
    const remDays = b.expiryDaysFromStart - currentDay;
    if (
      b.medicineId === medicine.id &&
      b.facilityId !== target.id &&
      b.quantity > 0 &&
      remDays > 1
    ) {
      const curr = stockByFacility.get(b.facilityId);
      if (!curr) {
        stockByFacility.set(b.facilityId, {
          units: b.quantity,
          earliestExpiry: remDays,
        });
      } else {
        curr.units += b.quantity;
        if (remDays < curr.earliestExpiry) curr.earliestExpiry = remDays;
      }
    }
  }

  const matches: NearestStockMatch[] = [];
  for (const fac of facilities) {
    const info = stockByFacility.get(fac.id);
    if (!info || info.units <= 0) continue;

    const distanceKm = calculateDistanceKm(fac, target);
    const transitHours = Number((distanceKm / 35 + 0.5).toFixed(1));
    const coldChainCompatible =
      medicine.storageRequirement !== "Cold-Chain" ||
      (fac.coldChainSupported && target.coldChainSupported);

    matches.push({
      facility: fac,
      availableUnits: info.units,
      distanceKm,
      transitHours,
      coldChainCompatible,
      earliestExpiryDays: info.earliestExpiry,
    });
  }

  return matches.sort((a, b) => a.distanceKm - b.distanceKm);
}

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
 * expiry windows and transport/cold-chain constraints.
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
  const proposals: TransferProposal[] = [];

  const deficitForecasts = forecasts.filter(
    (f) => f.severity === "Critical" || f.severity === "Warning"
  );

  for (const deficit of deficitForecasts) {
    const targetFacility = facilities.find((f) => f.id === deficit.facilityId);
    const medicine = medicines.find((m) => m.id === deficit.medicineId);
    if (!targetFacility || !medicine) continue;

    // Desired quantity to reach minSafetyDays + 7 days buffer
    const desiredCoverageDays = medicine.minSafetyDays + 7;
    const neededUnits = Math.max(
      1,
      Math.ceil(
        desiredCoverageDays * deficit.projectedDailyUsage - deficit.totalStock
      )
    );

    // Find surplus facilities with healthy stock or expiring batches
    const candidateBatches = batches
      .filter((b) => {
        if (b.medicineId !== medicine.id || b.facilityId === targetFacility.id)
          return false;
        const daysToExpiry = b.expiryDaysFromStart - currentDay;
        return b.quantity > 0 && daysToExpiry > 3; // must survive transit + usage
      })
      .sort((a, b) => a.expiryDaysFromStart - b.expiryDaysFromStart); // FEFO first

    for (const batch of candidateBatches) {
      const sourceFacility = facilities.find((f) => f.id === batch.facilityId);
      if (!sourceFacility) continue;

      const sourceForecast = forecasts.find(
        (f) => f.facilityId === sourceFacility.id && f.medicineId === medicine.id
      );
      if (!sourceForecast || sourceForecast.daysUntilStockout <= medicine.minSafetyDays + 3) {
        continue;
      }

      const coldChainCompatible =
        medicine.storageRequirement !== "Cold-Chain" ||
        (sourceFacility.coldChainSupported && targetFacility.coldChainSupported);

      if (!coldChainCompatible) continue;

      // Keep at least safety buffer at source
      const sourceSafetyUnits = Math.ceil(
        sourceForecast.projectedDailyUsage * (medicine.minSafetyDays + 3)
      );
      const maxSourceSurplus = Math.max(
        0,
        sourceForecast.totalStock - sourceSafetyUnits
      );
      const transferQty = Math.min(neededUnits, batch.quantity, maxSourceSurplus);
      if (transferQty <= 0) continue;

      const distanceKm = calculateDistanceKm(sourceFacility, targetFacility);
      const transitHours = Number((distanceKm / 35 + 0.5).toFixed(1));

      const expiryItem = expiryRisks.find((e) => e.batchId === batch.id);
      const expirySavedUnits = expiryItem
        ? Math.min(transferQty, expiryItem.atRiskWasteUnits)
        : 0;

      const coverageGainDays = Number(
        (transferQty / Math.max(0.5, deficit.projectedDailyUsage)).toFixed(1)
      );

      const targetConsumption = consumption.find(
        (c) =>
          c.facilityId === targetFacility.id && c.medicineId === medicine.id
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

      break; // One primary proposal per deficit facility+medicine
    }
  }

  return proposals.sort(
    (a, b) => b.expirySavedUnits - a.expirySavedUnits || b.coverageGainDays - a.coverageGainDays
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

  const matches: NearestStockMatch[] = [];

  for (const fac of facilities) {
    if (fac.id === target.id) continue;

    const validBatches = batches.filter(
      (b) =>
        b.facilityId === fac.id &&
        b.medicineId === medicine.id &&
        b.quantity > 0 &&
        b.expiryDaysFromStart - currentDay > 1
    );

    const availableUnits = validBatches.reduce((sum, b) => sum + b.quantity, 0);
    if (availableUnits <= 0) continue;

    const earliestExpiryDays = Math.min(
      ...validBatches.map((b) => b.expiryDaysFromStart - currentDay)
    );
    const distanceKm = calculateDistanceKm(fac, target);
    const transitHours = Number((distanceKm / 35 + 0.5).toFixed(1));
    const coldChainCompatible =
      medicine.storageRequirement !== "Cold-Chain" ||
      (fac.coldChainSupported && target.coldChainSupported);

    matches.push({
      facility: fac,
      availableUnits,
      distanceKm,
      transitHours,
      coldChainCompatible,
      earliestExpiryDays,
    });
  }

  return matches.sort((a, b) => a.distanceKm - b.distanceKm);
}

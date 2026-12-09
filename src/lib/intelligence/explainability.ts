import {
  ConsumptionRecord,
  ExpiryRiskItem,
  Facility,
  InventoryBatch,
  Medicine,
  ProcurementRecommendation,
  StockoutForecast,
  TransferProposal,
} from "@/types/supply-chain";

export interface DecisionExplanation {
  facilityId: string;
  medicineId: string;
  headline: string;
  severity: "Critical" | "Warning" | "Healthy";
  why: string[];
  affected: string[];
  recommendedActions: string[];
  projectedImpact: string;
}

export function buildDecisionExplanation(
  facility: Facility,
  medicine: Medicine,
  batches: InventoryBatch[],
  consumption: ConsumptionRecord | undefined,
  forecast: StockoutForecast | undefined,
  expiryRisks: ExpiryRiskItem[],
  proposals: TransferProposal[],
  procurements: ProcurementRecommendation[],
  currentDay: number
): DecisionExplanation {
  const facilityBatches = batches.filter(
    (b) =>
      b.facilityId === facility.id &&
      b.medicineId === medicine.id &&
      b.quantity > 0
  );

  const incomingProposals = proposals.filter(
    (p) =>
      p.toFacilityId === facility.id &&
      p.medicineId === medicine.id &&
      p.status !== "Rejected"
  );
  const outgoingProposals = proposals.filter(
    (p) =>
      p.fromFacilityId === facility.id &&
      p.medicineId === medicine.id &&
      p.status !== "Rejected"
  );
  const relatedExpiry = expiryRisks.filter(
    (e) => e.facilityId === facility.id && e.medicineId === medicine.id
  );
  const relatedProcurement = procurements.find(
    (r) => r.facilityId === facility.id && r.medicineId === medicine.id
  );

  const why: string[] = [];
  if (forecast) {
    why.push(
      `Current usable inventory is ${forecast.totalStock} ${medicine.unit}, with projected usage of ${forecast.projectedDailyUsage} ${medicine.unit}/day (${consumption?.trendFactor ?? "stable"} trend).`
    );
    if (forecast.daysUntilStockout <= medicine.minSafetyDays) {
      why.push(
        `Days until stockout (${forecast.daysUntilStockout}d) is below the ${medicine.minSafetyDays}-day safety threshold.`
      );
    }
  }
  if (relatedExpiry.length > 0) {
    const wasteTotal = relatedExpiry.reduce(
      (s, e) => s + e.atRiskWasteUnits,
      0
    );
    why.push(
      `${wasteTotal} ${medicine.unit} across ${relatedExpiry.length} batch(es) may expire before local consumption.`
    );
  }
  if (relatedProcurement?.bridgeTransferNeeded) {
    why.push(
      `Supplier lead time (${relatedProcurement.leadTimeDays}d) exceeds remaining stock coverage (${relatedProcurement.daysUntilStockout}d).`
    );
  }
  if (why.length === 0) {
    why.push(
      `Stock levels and consumption trends are balanced with no immediate expiry or lead-time bottlenecks.`
    );
  }

  const affected: string[] = [
    `${facility.name} (${facilityBatches.length} active batch${facilityBatches.length === 1 ? "" : "es"})`,
  ];
  for (const b of facilityBatches) {
    const remDays = b.expiryDaysFromStart - currentDay;
    affected.push(
      `Batch ${b.batchNumber}: ${b.quantity} ${medicine.unit} (expires in ${remDays}d)`
    );
  }

  const recommendedActions: string[] = [];
  for (const p of incomingProposals) {
    recommendedActions.push(
      `Receive ${p.quantity} ${medicine.unit} via transfer (${p.distanceKm} km, ${p.transitHours}h transit) — status: ${p.status}.`
    );
  }
  for (const p of outgoingProposals) {
    recommendedActions.push(
      `Redistribute ${p.quantity} ${medicine.unit} to cover a nearby shortage and save ${p.expirySavedUnits} units from expiry — status: ${p.status}.`
    );
  }
  if (relatedProcurement) {
    recommendedActions.push(
      `Place replenishment order for ${relatedProcurement.recommendedQty} ${medicine.unit} (${relatedProcurement.urgency} urgency).`
    );
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push(
      "Continue standard FEFO dispensing and routine monitoring."
    );
  }

  const totalGainDays = incomingProposals.reduce(
    (s, p) => s + p.coverageGainDays,
    0
  );
  const totalExpirySaved = [...incomingProposals, ...outgoingProposals].reduce(
    (s, p) => s + p.expirySavedUnits,
    0
  );

  const projectedImpact =
    totalGainDays > 0 || totalExpirySaved > 0
      ? `+${totalGainDays.toFixed(1)} days of stockout protection and ${totalExpirySaved} units saved from expiry.`
      : "Maintains target safety buffer with zero projected wastage.";

  return {
    facilityId: facility.id,
    medicineId: medicine.id,
    headline: `${facility.shortCode} • ${medicine.name}`,
    severity: forecast?.severity ?? "Healthy",
    why,
    affected,
    recommendedActions,
    projectedImpact,
  };
}

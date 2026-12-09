import {
  Facility,
  Medicine,
  ProcurementRecommendation,
  StockoutForecast,
  SupplierProfile,
} from "@/types/supply-chain";

/**
 * Generates lead-time-aware procurement recommendations using O(1) Map lookups.
 */
export function generateProcurementRecommendations(
  facilities: Facility[],
  medicines: Medicine[],
  forecasts: StockoutForecast[],
  suppliers: SupplierProfile[]
): ProcurementRecommendation[] {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const medicineMap = new Map(medicines.map((m) => [m.id, m]));
  const supplierMap = new Map(suppliers.map((s) => [s.medicineId, s]));

  const recommendations: ProcurementRecommendation[] = [];

  for (const forecast of forecasts) {
    const facility = facilityMap.get(forecast.facilityId);
    const medicine = medicineMap.get(forecast.medicineId);
    const supplier = supplierMap.get(forecast.medicineId);

    if (!facility || !medicine || !supplier) continue;

    const reorderPointDays = supplier.leadTimeDays + medicine.minSafetyDays;
    if (forecast.daysUntilStockout > reorderPointDays) continue;

    const targetDays = supplier.leadTimeDays + 21;
    const rawQty = Math.ceil(
      targetDays * forecast.projectedDailyUsage - forecast.totalStock
    );
    const recommendedQty = Math.max(supplier.minOrderQty, rawQty);

    const bridgeTransferNeeded =
      forecast.daysUntilStockout < supplier.leadTimeDays;

    const urgency: ProcurementRecommendation["urgency"] =
      forecast.daysUntilStockout <= 5
        ? "Critical"
        : forecast.daysUntilStockout <= supplier.leadTimeDays
          ? "High"
          : "Moderate";

    recommendations.push({
      id: `po-${facility.id}-${medicine.id}`,
      facilityId: facility.id,
      medicineId: medicine.id,
      currentStock: forecast.totalStock,
      projectedDailyUsage: forecast.projectedDailyUsage,
      daysUntilStockout: forecast.daysUntilStockout,
      leadTimeDays: supplier.leadTimeDays,
      recommendedQty,
      urgency,
      bridgeTransferNeeded,
      rationale: bridgeTransferNeeded
        ? `Stock runs out in ${forecast.daysUntilStockout}d, which is faster than ${supplier.supplierName}'s ${supplier.leadTimeDays}d lead time. Order ${recommendedQty} ${medicine.unit} now and approve a bridge transfer.`
        : `Coverage (${forecast.daysUntilStockout}d) is below the ${reorderPointDays}d reorder threshold (${supplier.leadTimeDays}d lead time + ${medicine.minSafetyDays}d safety).`,
      status: "Pending",
    });
  }

  return recommendations.sort(
    (a, b) => a.daysUntilStockout - b.daysUntilStockout
  );
}

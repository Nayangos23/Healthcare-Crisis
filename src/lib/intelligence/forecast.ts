import {
  ConsumptionRecord,
  ExpiryRiskItem,
  Facility,
  InventoryBatch,
  Medicine,
  StockoutForecast,
} from "@/types/supply-chain";

/**
 * Computes weighted daily usage giving higher weight (60%) to the most recent
 * 7 days of consumption and 40% to the historical baseline, scaled by trend.
 */
export function getProjectedDailyUsage(record: ConsumptionRecord): number {
  const history = record.dailyHistory;
  if (history.length === 0) return record.avgDailyUsage;

  const recent7 = history.slice(-7);
  const recentAvg =
    recent7.reduce((sum, val) => sum + val, 0) / recent7.length;
  const baseline = record.avgDailyUsage;

  const multiplier =
    record.trendFactor === "spike"
      ? 1.15
      : record.trendFactor === "rising"
        ? 1.05
        : 1.0;

  return Number(((recentAvg * 0.6 + baseline * 0.4) * multiplier).toFixed(2));
}

/**
 * Forecasts stockout risk for every (facility, medicine) pair using indexed
 * O(1) lookups for batches and consumption records.
 */
export function computeStockoutForecasts(
  facilities: Facility[],
  medicines: Medicine[],
  batches: InventoryBatch[],
  consumption: ConsumptionRecord[],
  currentDay = 0
): StockoutForecast[] {
  const stockMap = new Map<string, number>();
  for (const b of batches) {
    if (b.quantity > 0 && b.expiryDaysFromStart - currentDay > 0) {
      const key = `${b.facilityId}:${b.medicineId}`;
      stockMap.set(key, (stockMap.get(key) ?? 0) + b.quantity);
    }
  }

  const consumptionMap = new Map<string, ConsumptionRecord>();
  for (const c of consumption) {
    consumptionMap.set(`${c.facilityId}:${c.medicineId}`, c);
  }

  const forecasts: StockoutForecast[] = [];

  for (const facility of facilities) {
    for (const medicine of medicines) {
      const key = `${facility.id}:${medicine.id}`;
      const totalStock = stockMap.get(key) ?? 0;
      const record = consumptionMap.get(key);

      const projectedDailyUsage = record
        ? getProjectedDailyUsage(record)
        : 1.0;

      const daysUntilStockout =
        projectedDailyUsage > 0
          ? Number((totalStock / projectedDailyUsage).toFixed(1))
          : 999;

      const severity: StockoutForecast["severity"] =
        daysUntilStockout <= 5
          ? "Critical"
          : daysUntilStockout <= medicine.minSafetyDays + 5
            ? "Warning"
            : "Healthy";

      const explanation =
        severity === "Critical"
          ? `${facility.shortCode} has ${totalStock} ${medicine.unit} of ${medicine.name} remaining, projected to run out in ${daysUntilStockout} days at ${projectedDailyUsage}/day (${record?.trendFactor ?? "stable"} trend).`
          : severity === "Warning"
            ? `${facility.shortCode} has ${daysUntilStockout} days of ${medicine.name} coverage, approaching the ${medicine.minSafetyDays}-day safety buffer.`
            : `${facility.shortCode} has healthy ${medicine.name} reserves (${daysUntilStockout} days of supply).`;

      forecasts.push({
        facilityId: facility.id,
        medicineId: medicine.id,
        totalStock,
        projectedDailyUsage,
        daysUntilStockout,
        severity,
        explanation,
      });
    }
  }

  return forecasts.sort((a, b) => a.daysUntilStockout - b.daysUntilStockout);
}

/**
 * Identifies batches at risk of expiring before they can be consumed locally.
 */
export function computeExpiryRisks(
  facilities: Facility[],
  medicines: Medicine[],
  batches: InventoryBatch[],
  consumption: ConsumptionRecord[],
  currentDay = 0
): ExpiryRiskItem[] {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const medicineMap = new Map(medicines.map((m) => [m.id, m]));
  const consumptionMap = new Map(
    consumption.map((c) => [`${c.facilityId}:${c.medicineId}`, c])
  );

  const risks: ExpiryRiskItem[] = [];

  for (const batch of batches) {
    if (batch.quantity <= 0) continue;

    const daysToExpiry = batch.expiryDaysFromStart - currentDay;
    if (daysToExpiry <= 0 || daysToExpiry > 30) continue;

    const facility = facilityMap.get(batch.facilityId);
    const medicine = medicineMap.get(batch.medicineId);
    const record = consumptionMap.get(`${batch.facilityId}:${batch.medicineId}`);

    const dailyUsage = record ? getProjectedDailyUsage(record) : 1.0;
    const projectedLocalUsageBeforeExpiry = Math.floor(
      dailyUsage * daysToExpiry
    );
    const atRiskWasteUnits = Math.max(
      0,
      batch.quantity - projectedLocalUsageBeforeExpiry
    );

    if (atRiskWasteUnits === 0 && daysToExpiry > 14) continue;

    const riskLevel: ExpiryRiskItem["riskLevel"] =
      atRiskWasteUnits > 0 && daysToExpiry <= 15
        ? "Critical"
        : atRiskWasteUnits > 0
          ? "Warning"
          : "Low";

    const recommendedAction =
      atRiskWasteUnits > 0
        ? `Redistribute ${atRiskWasteUnits} ${medicine?.unit ?? "units"} to a high-demand facility before Day ${batch.expiryDaysFromStart}.`
        : `Prioritize FEFO (First-Expired, First-Out) dispensing at ${facility?.shortCode ?? batch.facilityId}.`;

    risks.push({
      batchId: batch.id,
      facilityId: batch.facilityId,
      medicineId: batch.medicineId,
      batchNumber: batch.batchNumber,
      quantity: batch.quantity,
      daysToExpiry,
      projectedLocalUsageBeforeExpiry,
      atRiskWasteUnits,
      riskLevel,
      recommendedAction,
    });
  }

  return risks.sort((a, b) => b.atRiskWasteUnits - a.atRiskWasteUnits);
}

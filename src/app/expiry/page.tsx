"use client";

import { useMemo } from "react";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useSimulation } from "@/context/SimulationContext";

export default function ExpiryPage() {
  const { facilities, medicines, expiryRisks } = useSimulation();

  const facilityMap = useMemo(
    () => new Map(facilities.map((f) => [f.id, f])),
    [facilities]
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines]
  );

  const criticalWaste = expiryRisks
    .filter((e) => e.riskLevel === "Critical")
    .reduce((s, e) => s + e.atRiskWasteUnits, 0);
  const warningWaste = expiryRisks
    .filter((e) => e.riskLevel === "Warning")
    .reduce((s, e) => s + e.atRiskWasteUnits, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Medicine Expiry Intelligence
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Identifies batches likely to expire before local consumption and
          recommends FEFO or cross-facility redistribution.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-600">
            Critical Expiry Waste (≤ 15d)
          </div>
          <div className="mt-1.5 text-2xl font-bold text-rose-700">
            {criticalWaste} units
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-600">
            Warning Expiry Waste (16–30d)
          </div>
          <div className="mt-1.5 text-2xl font-bold text-amber-700">
            {warningWaste} units
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-600">
            Batches Flagged
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {expiryRisks.length}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            At-Risk Batches &amp; Recommended Interventions
          </h2>
        </div>

        {expiryRisks.length === 0 ? (
          <div className="p-6 text-sm text-slate-600 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            No batches are currently at risk of expiring before consumption.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-700">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    Batch
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Facility
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Medicine
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Qty
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Days to Expiry
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Projected Waste
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Recommended Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {expiryRisks.map((item) => {
                  const fac = facilityMap.get(item.facilityId);
                  const med = medicineMap.get(item.medicineId);
                  return (
                    <tr key={item.batchId} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {item.batchNumber}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {fac?.shortCode}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {med?.name}
                      </td>
                      <td className="px-5 py-3.5">{item.quantity}</td>
                      <td className="px-5 py-3.5 font-semibold">
                        {item.daysToExpiry}d
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          level={item.riskLevel}
                          label={`${item.atRiskWasteUnits} units`}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {item.recommendedAction}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

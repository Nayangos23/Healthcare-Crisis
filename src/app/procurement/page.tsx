"use client";

import { useMemo } from "react";
import { AlertCircle, CheckCircle2, ShoppingCart } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useSimulation } from "@/context/SimulationContext";

export default function ProcurementPage() {
  const { facilities, medicines, suppliers, procurements, orderProcurement } =
    useSimulation();

  const facilityMap = useMemo(
    () => new Map(facilities.map((f) => [f.id, f])),
    [facilities]
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines]
  );
  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.medicineId, s])),
    [suppliers]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Intelligent Procurement Planning
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Lead-time-aware purchase recommendations based on consumption trends,
          available stock, and supplier delivery windows.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <ShoppingCart
            className="h-4 w-4 text-emerald-600"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-slate-900">
            Recommended Replenishment Orders
          </h2>
        </div>

        {procurements.length === 0 ? (
          <div className="p-6 text-sm text-slate-600 flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
            All facilities have sufficient coverage above supplier lead-time
            thresholds.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {procurements.map((rec) => {
              const fac = facilityMap.get(rec.facilityId);
              const med = medicineMap.get(rec.medicineId);
              const sup = supplierMap.get(rec.medicineId);

              return (
                <div
                  key={rec.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {fac?.shortCode} • {med?.name}
                      </span>
                      <StatusBadge
                        level={rec.urgency}
                        label={`${rec.urgency} Urgency`}
                      />
                      {rec.bridgeTransferNeeded && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                          Bridge Transfer Needed
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600">{rec.rationale}</p>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-4 pt-1">
                      <span>Supplier: {sup?.supplierName}</span>
                      <span>Lead Time: {rec.leadTimeDays} days</span>
                      <span>Current Stock: {rec.currentStock}</span>
                      <span>
                        Suggested Order:{" "}
                        <strong className="text-slate-900">
                          {rec.recommendedQty} {med?.unit}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {rec.status === "Pending" ? (
                      <button
                        type="button"
                        onClick={() => orderProcurement(rec.id)}
                        aria-label={`Place replenishment order for ${rec.recommendedQty} ${med?.unit ?? "units"} of ${med?.name} at ${fac?.shortCode}`}
                        className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        Place Order ({rec.recommendedQty})
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        {rec.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

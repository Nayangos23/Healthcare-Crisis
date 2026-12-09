"use client";

import {
  ArrowRight,
  CheckCircle2,
  Snowflake,
  Truck,
  XCircle,
} from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";

export default function RedistributionPage() {
  const {
    facilities,
    medicines,
    proposals,
    approveTransfer,
    rejectTransfer,
  } = useSimulation();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Smart Resource Redistribution
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Matches facilities with surplus or near-expiry stock to facilities
          facing predicted shortages, verifying expiry and transport
          constraints.
        </p>
      </div>

      {proposals.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No active transfer proposals are needed right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {proposals.map((p) => {
            const from = facilities.find((f) => f.id === p.fromFacilityId);
            const to = facilities.find((f) => f.id === p.toFacilityId);
            const med = medicines.find((m) => m.id === p.medicineId);

            return (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-slate-900">
                      {from?.shortCode}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <span className="font-semibold text-slate-900">
                      {to?.shortCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold">
                      {p.quantity} {med?.unit} • {med?.name}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600">{p.reason}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100">
                      <Truck className="h-3.5 w-3.5 text-slate-500" />
                      {p.distanceKm} km ({p.transitHours}h transit)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100">
                      <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                      {p.coldChainCompatible
                        ? "Cold-Chain / Handling Verified"
                        : "Incompatible"}
                    </span>
                    <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 font-medium">
                      +{p.coverageGainDays}d coverage
                    </span>
                    {p.expirySavedUnits > 0 && (
                      <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 font-medium">
                        Saves {p.expirySavedUnits} expiring units
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {p.status === "Pending" ? (
                    <>
                      <button
                        onClick={() => approveTransfer(p.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve Transfer
                      </button>
                      <button
                        onClick={() => rejectTransfer(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        p.status === "Approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

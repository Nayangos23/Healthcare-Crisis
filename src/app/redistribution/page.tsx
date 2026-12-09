"use client";

import { useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Snowflake,
  Truck,
  XCircle,
} from "lucide-react";
import { NetworkTopology } from "@/components/NetworkTopology";
import { useSimulation } from "@/context/SimulationContext";

export default function RedistributionPage() {
  const {
    facilities,
    medicines,
    forecasts,
    proposals,
    approveTransfer,
    rejectTransfer,
  } = useSimulation();

  const facilityMap = useMemo(
    () => new Map(facilities.map((f) => [f.id, f])),
    [facilities]
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines]
  );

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

      <NetworkTopology
        facilities={facilities}
        forecasts={forecasts}
        proposals={proposals}
      />

      {proposals.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          No active transfer proposals are needed right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {proposals.map((p) => {
            const from = facilityMap.get(p.fromFacilityId);
            const to = facilityMap.get(p.toFacilityId);
            const med = medicineMap.get(p.medicineId);

            return (
              <article
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-slate-900">
                      {from?.shortCode}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-slate-900">
                      {to?.shortCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold">
                      {p.quantity} {med?.unit} • {med?.name}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600">{p.reason}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100">
                      <Truck
                        className="h-3.5 w-3.5 text-slate-600"
                        aria-hidden="true"
                      />
                      {p.distanceKm} km ({p.transitHours}h transit)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100">
                      <Snowflake
                        className="h-3.5 w-3.5 text-sky-600"
                        aria-hidden="true"
                      />
                      {p.coldChainCompatible
                        ? "Cold-Chain / Handling Verified"
                        : "Incompatible"}
                    </span>
                    <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 font-medium">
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
                        type="button"
                        onClick={() => approveTransfer(p.id)}
                        aria-label={`Approve transfer of ${p.quantity} ${med?.unit ?? "units"} from ${from?.shortCode} to ${to?.shortCode}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve Transfer
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectTransfer(p.id)}
                        aria-label={`Reject transfer from ${from?.shortCode} to ${to?.shortCode}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        p.status === "Approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

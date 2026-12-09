"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";
import { findNearestAvailableStock } from "@/lib/intelligence";

export default function CommandCenterPage() {
  const {
    currentDay,
    facilities,
    medicines,
    batches,
    forecasts,
    expiryRisks,
    proposals,
    auditLog,
    approveTransfer,
    emergencyDispatch,
  } = useSimulation();

  const [triageFacilityId, setTriageFacilityId] = useState(
    facilities[0]?.id ?? "fac-a"
  );
  const [triageMedicineId, setTriageMedicineId] = useState(
    medicines[0]?.id ?? "med-x"
  );

  const criticalStockouts = forecasts.filter((f) => f.severity === "Critical");
  const totalExpiryWasteUnits = expiryRisks.reduce(
    (sum, e) => sum + e.atRiskWasteUnits,
    0
  );
  const pendingProposals = proposals.filter((p) => p.status === "Pending");
  const healthyCount = forecasts.filter((f) => f.severity === "Healthy").length;
  const networkHealthPct = Math.round(
    (healthyCount / Math.max(1, forecasts.length)) * 100
  );

  const nearestMatches = useMemo(
    () =>
      findNearestAvailableStock(
        triageFacilityId,
        triageMedicineId,
        facilities,
        medicines,
        batches,
        currentDay
      ),
    [triageFacilityId, triageMedicineId, facilities, medicines, batches, currentDay]
  );

  function handleExportReport() {
    const report = {
      generatedAtDay: currentDay,
      summary: {
        criticalStockouts: criticalStockouts.length,
        unitsAtExpiryRisk: totalExpiryWasteUnits,
        pendingProposals: pendingProposals.length,
        networkHealthPct,
      },
      forecasts,
      expiryRisks,
      proposals,
      auditLog,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medpulse-supply-report-day-${currentDay}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    const headers = [
      "Facility",
      "Medicine",
      "TotalStock",
      "ProjectedDailyUsage",
      "DaysUntilStockout",
      "Severity",
    ];
    const rows = forecasts.map((f) => [
      f.facilityId,
      f.medicineId,
      f.totalStock,
      f.projectedDailyUsage,
      f.daysUntilStockout,
      f.severity,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medpulse-forecasts-day-${currentDay}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Network Command Center
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time medicine inventory visibility, predicted stockout risks,
            and AI-recommended redistribution across all facilities.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Critical Stockout Alerts</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {criticalStockouts.length}
          </div>
          <div className="mt-1 text-xs text-rose-700 font-medium">
            ≤ 5 days of coverage remaining
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Units at Expiry Risk</span>
            <CalendarClock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {totalExpiryWasteUnits}
          </div>
          <div className="mt-1 text-xs text-amber-700 font-medium">
            Projected unconsumed before expiry
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Pending Transfer Proposals</span>
            <ArrowLeftRight className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {pendingProposals.length}
          </div>
          <div className="mt-1 text-xs text-emerald-700 font-medium">
            Ready for authorized approval
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Network Coverage Health</span>
            <ShieldCheck className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {networkHealthPct}%
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {healthyCount} of {forecasts.length} facility-medicine pairs healthy
          </div>
        </div>
      </div>

      {/* Emergency Patient Triage: Nearest Available Stock Locator */}
      <section
        aria-labelledby="emergency-triage-heading"
        className="bg-white rounded-xl border border-rose-200 p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Siren className="h-5 w-5 text-rose-600" aria-hidden="true" />
            <h2
              id="emergency-triage-heading"
              className="text-base font-semibold text-slate-900"
            >
              Emergency Patient Triage — Nearest Available Stock Locator
            </h2>
          </div>
          <span className="text-xs font-medium text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md">
            Instant Cross-Facility Lookup
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="triage-facility"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Requesting Facility (Patient Location)
            </label>
            <select
              id="triage-facility"
              value={triageFacilityId}
              onChange={(e) => setTriageFacilityId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="triage-medicine"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Needed Essential Medicine
            </label>
            <select
              id="triage-medicine"
              value={triageMedicineId}
              onChange={(e) => setTriageMedicineId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {nearestMatches.length === 0 ? (
            <div className="text-sm text-slate-600">
              No nearby facilities currently hold usable stock for this
              medicine.
            </div>
          ) : (
            nearestMatches.map((match) => (
              <div
                key={match.facility.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">
                    {match.facility.shortCode} ({match.distanceKm} km away)
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {match.availableUnits} units available • ETA{" "}
                    {match.transitHours}h • Earliest expiry in{" "}
                    {match.earliestExpiryDays}d
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    emergencyDispatch(
                      match.facility.id,
                      triageFacilityId,
                      triageMedicineId,
                      Math.min(10, match.availableUnits)
                    )
                  }
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                >
                  Dispatch {Math.min(10, match.availableUnits)} Units
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Facility x Medicine Inventory Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cross-Facility Inventory &amp; Coverage Matrix
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Live stock units and predicted days until stockout across the
              healthcare network.
            </p>
          </div>
          <Link
            href="/intelligence"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
          >
            Open AI Decision Console →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-700 text-xs uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Medicine
                </th>
                {facilities.map((fac) => (
                  <th key={fac.id} scope="col" className="px-5 py-3 font-semibold">
                    <div>{fac.shortCode}</div>
                    <div className="text-[11px] font-normal normal-case text-slate-500">
                      {fac.location.region}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {medicines.map((med) => (
                <tr key={med.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">
                      {med.name}
                    </div>
                    <div className="text-xs text-slate-600">
                      {med.category} • {med.storageRequirement}
                    </div>
                  </td>
                  {facilities.map((fac) => {
                    const f = forecasts.find(
                      (item) =>
                        item.facilityId === fac.id && item.medicineId === med.id
                    );
                    if (!f)
                      return (
                        <td key={fac.id} className="px-5 py-4">
                          —
                        </td>
                      );

                    const badgeClass =
                      f.severity === "Critical"
                        ? "bg-rose-100 text-rose-800 border-rose-200"
                        : f.severity === "Warning"
                          ? "bg-amber-100 text-amber-800 border-amber-200"
                          : "bg-emerald-100 text-emerald-800 border-emerald-200";

                    return (
                      <td key={fac.id} className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-base font-bold text-slate-900">
                            {f.totalStock}
                          </span>
                          <span className="text-xs text-slate-600">
                            {med.unit}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}
                          >
                            {f.daysUntilStockout}d left • {f.severity}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Priority AI Action Feed + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Top Priority AI Redistribution Actions
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Matched surplus &amp; near-expiry stock with predicted shortages.
              </p>
            </div>
            <Link
              href="/redistribution"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View All Proposals →
            </Link>
          </div>

          <div className="divide-y divide-slate-200">
            {proposals.length === 0 ? (
              <div className="p-6 text-sm text-slate-600 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                All facilities are currently balanced with no pending transfers.
              </div>
            ) : (
              proposals.slice(0, 4).map((p) => {
                const from = facilities.find((f) => f.id === p.fromFacilityId);
                const to = facilities.find((f) => f.id === p.toFacilityId);
                const med = medicines.find((m) => m.id === p.medicineId);

                return (
                  <div
                    key={p.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {from?.shortCode} → {to?.shortCode}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-medium">
                          {p.quantity} {med?.unit} of {med?.name}
                        </span>
                        {p.expirySavedUnits > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium">
                            Saves {p.expirySavedUnits} expiring units
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{p.reason}</p>
                    </div>

                    <div className="shrink-0">
                      {p.status === "Pending" ? (
                        <button
                          type="button"
                          onClick={() => approveTransfer(p.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                        >
                          Approve Transfer
                        </button>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                          {p.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Decision Audit Trail */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Decision Audit Trail
            </h2>
          </div>
          <div className="p-4 flex-1 space-y-2.5 text-xs">
            {auditLog.length === 0 ? (
              <p className="text-slate-600">
                No actions recorded yet. Approve a transfer, dispatch emergency
                stock, or place an order to log decisions.
              </p>
            ) : (
              auditLog.slice(0, 6).map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="font-semibold text-slate-800">
                    Day {entry.day} • {entry.action.replace("_", " ")}
                  </div>
                  <div className="text-slate-600 mt-0.5">{entry.summary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

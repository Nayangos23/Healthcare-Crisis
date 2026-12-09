"use client";

import { useState } from "react";
import { BrainCircuit, FastForward, Flame, RotateCcw } from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";
import { buildDecisionExplanation } from "@/lib/intelligence";

export default function IntelligencePage() {
  const {
    currentDay,
    spikeActive,
    facilities,
    medicines,
    batches,
    consumption,
    forecasts,
    expiryRisks,
    proposals,
    procurements,
    advanceDays,
    toggleDemandSpike,
    resetSimulation,
  } = useSimulation();

  const [selectedFacilityId, setSelectedFacilityId] = useState(
    facilities[0]?.id ?? "fac-a"
  );
  const [selectedMedicineId, setSelectedMedicineId] = useState(
    medicines[0]?.id ?? "med-x"
  );

  const facility =
    facilities.find((f) => f.id === selectedFacilityId) ?? facilities[0];
  const medicine =
    medicines.find((m) => m.id === selectedMedicineId) ?? medicines[0];

  const explanation = buildDecisionExplanation(
    facility,
    medicine,
    batches,
    consumption.find(
      (c) => c.facilityId === facility.id && c.medicineId === medicine.id
    ),
    forecasts.find(
      (f) => f.facilityId === facility.id && f.medicineId === medicine.id
    ),
    expiryRisks,
    proposals,
    procurements,
    currentDay
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Decision Intelligence &amp; Scenario Simulator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Transparent reasoning explaining why shortages or wastage occur, which
          facilities and batches are affected, and which actions mitigate risk.
        </p>
      </div>

      {/* Scenario Simulator Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-slate-900">
            Interactive Supply-Chain Simulator (Day {currentDay})
          </div>
          <div className="text-xs text-slate-500">
            Advance time or trigger demand surges to see AI predictions and
            transfer recommendations adapt live.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => advanceDays(1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5" />
            Advance +1 Day
          </button>
          <button
            onClick={() => advanceDays(3)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5" />
            Advance +3 Days
          </button>
          <button
            onClick={toggleDemandSpike}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
              spikeActive
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {spikeActive ? "Clear Demand Spike" : "Trigger Demand Spike"}
          </button>
          <button
            onClick={resetSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Baseline
          </button>
        </div>
      </div>

      {/* Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="intel-facility"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Select Facility
            </label>
            <select
              id="intel-facility"
              value={selectedFacilityId}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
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
              htmlFor="intel-medicine"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Select Medicine
            </label>
            <select
              id="intel-medicine"
              value={selectedMedicineId}
              onChange={(e) => setSelectedMedicineId(e.target.value)}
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

        {/* AI Decision Breakdown */}
        <div className="border-t border-slate-200 pt-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">
                {explanation.headline}
              </h2>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                explanation.severity === "Critical"
                  ? "bg-rose-100 text-rose-800"
                  : explanation.severity === "Warning"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {explanation.severity} Risk
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                1. Why This Occurs
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                {explanation.why.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                2. Affected Facilities &amp; Batches
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                {explanation.affected.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
                3. Recommended Actions &amp; Impact
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-800 list-disc pl-4">
                {explanation.recommendedActions.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              <div className="mt-3 pt-2.5 border-t border-emerald-200 text-xs font-semibold text-emerald-900">
                Projected Impact: {explanation.projectedImpact}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

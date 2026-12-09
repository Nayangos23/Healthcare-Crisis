"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatusBadge } from "@/components/StatusBadge";
import { useSimulation } from "@/context/SimulationContext";

export default function StockoutsPage() {
  const { facilities, medicines, forecasts, consumption } = useSimulation();
  const [selectedKey, setSelectedKey] = useState<string>(
    forecasts[0] ? `${forecasts[0].facilityId}:${forecasts[0].medicineId}` : ""
  );

  const facilityMap = useMemo(
    () => new Map(facilities.map((f) => [f.id, f])),
    [facilities]
  );
  const medicineMap = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines]
  );
  const consumptionMap = useMemo(
    () =>
      new Map(consumption.map((c) => [`${c.facilityId}:${c.medicineId}`, c])),
    [consumption]
  );

  const activeForecast =
    forecasts.find(
      (f) => `${f.facilityId}:${f.medicineId}` === selectedKey
    ) ?? forecasts[0];

  const chartData = useMemo(() => {
    if (!activeForecast) return [];
    const rec = consumptionMap.get(
      `${activeForecast.facilityId}:${activeForecast.medicineId}`
    );
    const history = rec?.dailyHistory ?? [];
    const points: { day: string; usage: number; projectedStock: number }[] = [];

    history.forEach((val, idx) => {
      points.push({
        day: `D-${history.length - idx}`,
        usage: val,
        projectedStock: activeForecast.totalStock,
      });
    });

    let remaining = activeForecast.totalStock;
    for (let d = 1; d <= 10; d++) {
      remaining = Math.max(
        0,
        Number((remaining - activeForecast.projectedDailyUsage).toFixed(1))
      );
      points.push({
        day: `+${d}d`,
        usage: activeForecast.projectedDailyUsage,
        projectedStock: remaining,
      });
    }
    return points;
  }, [activeForecast, consumptionMap]);

  const activeFacility = activeForecast
    ? facilityMap.get(activeForecast.facilityId)
    : undefined;
  const activeMedicine = activeForecast
    ? medicineMap.get(activeForecast.medicineId)
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Predictive Stockout Intelligence
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          AI-weighted consumption analysis forecasting days-until-stockout across
          every facility and medicine.
        </p>
      </div>

      {/* Chart for Selected Pair */}
      {activeForecast && (
        <section
          aria-labelledby="stockout-chart-heading"
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2
                id="stockout-chart-heading"
                className="text-base font-semibold text-slate-900"
              >
                14-Day Consumption &amp; 10-Day Stock Projection
              </h2>
              <p className="text-xs text-slate-600">
                {activeFacility?.name} • {activeMedicine?.name}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
              Projected Usage: {activeForecast.projectedDailyUsage}/day
            </span>
          </div>

          <div
            className="h-64 w-full"
            role="img"
            aria-label={`Stock projection chart for ${activeFacility?.shortCode ?? ""} ${activeMedicine?.name ?? ""}, projected to run out in ${activeForecast.daysUntilStockout} days.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="projectedStock"
                  name="Projected Stock"
                  stroke="#059669"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="usage"
                  name="Daily Usage"
                  stroke="#e11d48"
                  fill="#ffe4e6"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Ranked Stockout Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Ranked Stockout Risk Queue
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-700">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Facility
                </th>
                <th scope="col" className="px-5 py-3">
                  Medicine
                </th>
                <th scope="col" className="px-5 py-3">
                  Current Stock
                </th>
                <th scope="col" className="px-5 py-3">
                  Daily Usage
                </th>
                <th scope="col" className="px-5 py-3">
                  Days Until Stockout
                </th>
                <th scope="col" className="px-5 py-3">
                  Severity
                </th>
                <th scope="col" className="px-5 py-3">
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {forecasts.map((f) => {
                const fac = facilityMap.get(f.facilityId);
                const med = medicineMap.get(f.medicineId);
                const key = `${f.facilityId}:${f.medicineId}`;
                const isSelected =
                  key ===
                  `${activeForecast?.facilityId}:${activeForecast?.medicineId}`;

                return (
                  <tr
                    key={key}
                    className={`transition-colors ${
                      isSelected ? "bg-emerald-50/60" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {fac?.shortCode}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{med?.name}</td>
                    <td className="px-5 py-3.5 font-semibold">
                      {f.totalStock} {med?.unit}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {f.projectedDailyUsage}/day
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {f.daysUntilStockout} days
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge level={f.severity} />
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedKey(key)}
                        aria-pressed={isSelected}
                        className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        {isSelected ? "Viewing" : "View Chart"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

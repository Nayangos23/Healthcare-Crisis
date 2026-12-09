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
import { AlertTriangle } from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";

export default function StockoutsPage() {
  const { facilities, medicines, forecasts, consumption } = useSimulation();
  const [selectedKey, setSelectedKey] = useState<string>(
    forecasts[0] ? `${forecasts[0].facilityId}:${forecasts[0].medicineId}` : ""
  );

  const activeForecast =
    forecasts.find(
      (f) => `${f.facilityId}:${f.medicineId}` === selectedKey
    ) ?? forecasts[0];

  const chartData = useMemo(() => {
    if (!activeForecast) return [];
    const rec = consumption.find(
      (c) =>
        c.facilityId === activeForecast.facilityId &&
        c.medicineId === activeForecast.medicineId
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
  }, [activeForecast, consumption]);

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
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                14-Day Consumption &amp; 10-Day Stock Projection
              </h2>
              <p className="text-xs text-slate-500">
                {
                  facilities.find((f) => f.id === activeForecast.facilityId)
                    ?.name
                }{" "}
                •{" "}
                {
                  medicines.find((m) => m.id === activeForecast.medicineId)
                    ?.name
                }
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
              Projected Usage: {activeForecast.projectedDailyUsage}/day
            </span>
          </div>

          <div className="h-64 w-full">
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
        </div>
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
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-5 py-3">Facility</th>
                <th className="px-5 py-3">Medicine</th>
                <th className="px-5 py-3">Current Stock</th>
                <th className="px-5 py-3">Daily Usage</th>
                <th className="px-5 py-3">Days Until Stockout</th>
                <th className="px-5 py-3">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {forecasts.map((f) => {
                const fac = facilities.find((x) => x.id === f.facilityId);
                const med = medicines.find((x) => x.id === f.medicineId);
                const key = `${f.facilityId}:${f.medicineId}`;
                const isSelected = key === `${activeForecast?.facilityId}:${activeForecast?.medicineId}`;

                return (
                  <tr
                    key={key}
                    onClick={() => setSelectedKey(key)}
                    className={`cursor-pointer transition-colors ${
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
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          f.severity === "Critical"
                            ? "bg-rose-100 text-rose-800"
                            : f.severity === "Warning"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {f.severity === "Critical" && (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {f.severity}
                      </span>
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

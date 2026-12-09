"use client";

import React from "react";
import { Facility, StockoutForecast, TransferProposal } from "@/types/supply-chain";

interface NetworkTopologyProps {
  facilities: Facility[];
  forecasts: StockoutForecast[];
  proposals: TransferProposal[];
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "fac-a": { x: 140, y: 170 },
  "fac-b": { x: 320, y: 65 },
  "fac-c": { x: 500, y: 165 },
};

/**
 * Accessible SVG network topology showing facility nodes, health status,
 * and active/approved cross-facility redistribution routes.
 */
export function NetworkTopology({
  facilities,
  forecasts,
  proposals,
}: NetworkTopologyProps) {
  const activeRoutes = proposals.filter((p) => p.status !== "Rejected");

  return (
    <section
      aria-labelledby="network-topology-heading"
      className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2
            id="network-topology-heading"
            className="text-base font-semibold text-slate-900"
          >
            Regional Redistribution Route Topology
          </h2>
          <p className="text-xs text-slate-600">
            Visualizing facility status and active surplus-to-deficit transfer
            corridors.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Critical Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Balanced
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 640 240"
          className="w-full max-w-2xl mx-auto h-52"
          role="img"
          aria-label="Network topology map showing Facility A, Facility B, and Facility C with active medicine transfer routes."
        >
          <defs>
            <marker
              id="arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="#059669" />
            </marker>
          </defs>

          {/* Route lines */}
          {activeRoutes.map((p, idx) => {
            const from = NODE_POSITIONS[p.fromFacilityId];
            const to = NODE_POSITIONS[p.toFacilityId];
            if (!from || !to) return null;

            const midX = (from.x + to.x) / 2;
            const midY = (from.y + to.y) / 2 - (idx % 2 === 0 ? 18 : -18);

            return (
              <g key={p.id}>
                <path
                  d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
                  fill="none"
                  stroke={p.status === "Approved" ? "#059669" : "#f59e0b"}
                  strokeWidth="2.5"
                  strokeDasharray={p.status === "Approved" ? undefined : "5 4"}
                  markerEnd="url(#arrow-active)"
                />
                <text
                  x={midX}
                  y={midY}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px] font-semibold"
                >
                  {p.quantity}u ({p.distanceKm} km)
                </text>
              </g>
            );
          })}

          {/* Facility nodes */}
          {facilities.map((fac) => {
            const pos = NODE_POSITIONS[fac.id];
            if (!pos) return null;
            const hasCritical = forecasts.some(
              (f) => f.facilityId === fac.id && f.severity === "Critical"
            );

            return (
              <g key={fac.id}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="26"
                  fill="#ffffff"
                  stroke={hasCritical ? "#e11d48" : "#059669"}
                  strokeWidth="3"
                />
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  className="fill-slate-900 text-[11px] font-bold"
                >
                  {fac.shortCode}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 42}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px]"
                >
                  {fac.location.region}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

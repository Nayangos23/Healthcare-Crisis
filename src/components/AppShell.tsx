"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BrainCircuit,
  CalendarClock,
  FastForward,
  Flame,
  LayoutDashboard,
  RotateCcw,
  ShoppingCart,
} from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/stockouts", label: "Predictive Stockouts", icon: AlertTriangle },
  { href: "/expiry", label: "Expiry Intelligence", icon: CalendarClock },
  { href: "/redistribution", label: "Smart Redistribution", icon: ArrowLeftRight },
  { href: "/procurement", label: "Procurement Planning", icon: ShoppingCart },
  { href: "/intelligence", label: "AI Decision Console", icon: BrainCircuit },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    currentDay,
    spikeActive,
    forecasts,
    proposals,
    advanceDays,
    toggleDemandSpike,
    resetSimulation,
  } = useSimulation();

  const criticalCount = forecasts.filter((f) => f.severity === "Critical").length;
  const pendingTransfers = proposals.filter((p) => p.status === "Pending").length;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-emerald-700 focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="font-semibold tracking-tight text-white">
              MedPulse AI
            </div>
            <div className="text-xs text-slate-300">
              Supply Intelligence
            </div>
          </div>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </span>
                {item.href === "/stockouts" && criticalCount > 0 && (
                  <span
                    aria-label={`${criticalCount} critical stockout alerts`}
                    className="px-1.5 py-0.5 text-xs rounded-full bg-rose-500 text-white font-semibold"
                  >
                    {criticalCount}
                  </span>
                )}
                {item.href === "/redistribution" && pendingTransfers > 0 && (
                  <span
                    aria-label={`${pendingTransfers} pending transfer proposals`}
                    className="px-1.5 py-0.5 text-xs rounded-full bg-amber-400 text-slate-950 font-semibold"
                  >
                    {pendingTransfers}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-300">
          Simulated Network: 3 Facilities • 3 Essential Medicines
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3" role="status" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-semibold">
              Simulation Day {currentDay}
            </span>
            {spikeActive && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-100 text-rose-800 text-xs font-semibold">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Demand Spike Active
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => advanceDays(1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              +1 Day
            </button>
            <button
              type="button"
              onClick={toggleDemandSpike}
              aria-pressed={spikeActive}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                spikeActive
                  ? "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {spikeActive ? "Clear Spike" : "Simulate Spike"}
            </button>
            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-6 max-w-7xl w-full mx-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}

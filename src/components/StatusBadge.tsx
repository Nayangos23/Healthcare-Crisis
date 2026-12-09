import React from "react";
import { AlertTriangle } from "lucide-react";

type BadgeLevel = "Critical" | "Warning" | "Healthy" | "High" | "Moderate" | "Low";

const BADGE_STYLES: Record<BadgeLevel, string> = {
  Critical: "bg-rose-100 text-rose-800 border-rose-200",
  High: "bg-amber-100 text-amber-800 border-amber-200",
  Warning: "bg-amber-100 text-amber-800 border-amber-200",
  Moderate: "bg-sky-100 text-sky-800 border-sky-200",
  Low: "bg-slate-100 text-slate-700 border-slate-200",
  Healthy: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

/**
 * Accessible severity/urgency status badge with non-color text label.
 */
export function StatusBadge({
  level,
  label,
}: {
  level: BadgeLevel;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BADGE_STYLES[level]}`}
    >
      {level === "Critical" && (
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      )}
      {label ?? level}
    </span>
  );
}

"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Global error boundary preventing unhandled runtime exceptions from
 * exposing internal stack traces to end users.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-rose-200 p-6 text-center space-y-4 shadow-xs">
        <div className="mx-auto h-10 w-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-slate-900">
          Something went wrong
        </h1>
        <p className="text-sm text-slate-600">
          An unexpected error occurred while processing supply-chain data.
          Please retry or return to the Command Center.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Command Center
          </Link>
        </div>
      </div>
    </div>
  );
}

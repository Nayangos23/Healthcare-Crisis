import Link from "next/link";

/**
 * Accessible 404 fallback page.
 */
export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 p-6 text-center space-y-4 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The requested supply-chain view does not exist.
        </p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          Return to Command Center
        </Link>
      </div>
    </div>
  );
}

import type { RiskCategory } from "../types";

export function RiskBadge({
  risk,
  isPredicted,
}: {
  risk: RiskCategory | string;
  isPredicted?: boolean;
}) {
  const styles: Record<string, string> = {
    Safe: "bg-emerald-50 text-emerald-700 border-emerald-200",
    "On Time": "bg-emerald-50 text-emerald-700 border-emerald-200",
    Landed: "bg-sky-50 text-sky-700 border-sky-200",
    "At Risk": "bg-amber-50 text-amber-700 border-amber-200",
    Delayed: "bg-amber-50 text-amber-700 border-amber-200",
    Critical: "bg-orange-50 text-orange-700 border-orange-200",
    "Confirmed Missed": "bg-rose-50 text-rose-700 border-rose-200",
    Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  };

  const cls = styles[risk] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const suffix =
    isPredicted !== undefined && risk !== "Safe"
      ? isPredicted
        ? " · Predicted"
        : " · Confirmed"
      : "";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {risk}
      {suffix}
    </span>
  );
}


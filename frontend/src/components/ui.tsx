import type { ReactNode } from "react";
import type { RiskCategory } from "../types";

export const time = (iso: string) => iso.slice(11, 16);

export const RISK_ORDER: RiskCategory[] = ["Confirmed Missed", "Critical", "At Risk", "Safe"];

export const byUrgency = <T extends { risk_category: RiskCategory }>(a: T, b: T) =>
  RISK_ORDER.indexOf(a.risk_category) - RISK_ORDER.indexOf(b.risk_category);

export interface Stat {
  label: string;
  value: ReactNode;
  note: string;
  tone?: "bad" | "warn";
}

/** One container split by hairlines: a figure is a label and a number. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  const cols = stats.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4";
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line ${cols}`}>
      {stats.map((s) => (
        <div
          key={s.label}
          className={`bg-white px-5 py-4 ${stats.length % 2 ? "max-lg:last:col-span-2" : ""}`}
        >
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd
            className={`mt-1 text-[28px] leading-9 ${
              s.tone === "bad" ? "text-bad" : s.tone === "warn" ? "text-warn" : ""
            }`}
          >
            {s.value}
          </dd>
          <dd className="text-xs text-muted">{s.note}</dd>
        </div>
      ))}
    </dl>
  );
}

const RISK_FILL: Record<string, string> = {
  "Confirmed Missed": "bg-bad",
  Critical: "bg-[#e5837f]",
  "At Risk": "bg-warn-mark",
  Safe: "bg-good",
};

/** Share of connections by outcome, as one stacked bar with its own legend. */
export function RiskBar({ counts }: { counts: Record<string, number> }) {
  const total = RISK_ORDER.reduce((sum, k) => sum + (counts[k] ?? 0), 0);
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-active" aria-hidden>
        {RISK_ORDER.map((k) =>
          counts[k] ? (
            <span key={k} className={RISK_FILL[k]} style={{ width: `${(counts[k] / total) * 100}%` }} />
          ) : null
        )}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        {RISK_ORDER.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${RISK_FILL[k]}`} />
            {k === "Confirmed Missed" ? "Missed" : k === "At Risk" ? "At risk" : k}
            <span className="font-semibold text-ink">{counts[k] ?? 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg bg-bad-bg px-4 py-3 text-sm text-bad">
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-control px-4 py-6 text-center text-sm text-muted">
      {children}
    </div>
  );
}

import type { RiskCategory } from "../types";

const STYLES: Record<string, string> = {
  Safe: "bg-good-bg text-good",
  "On Time": "bg-good-bg text-good",
  Landed: "bg-active text-ink",
  "At Risk": "bg-warn-bg text-warn",
  Delayed: "bg-warn-bg text-warn",
  Critical: "bg-bad-bg text-bad",
  "Confirmed Missed": "bg-bad text-white",
  Cancelled: "bg-bad-bg text-bad",
};

const LABELS: Record<string, string> = {
  "At Risk": "At risk",
  "On Time": "On time",
  "Confirmed Missed": "Missed",
};

export function RiskBadge({
  risk,
  isPredicted,
}: {
  risk: RiskCategory | string;
  isPredicted?: boolean;
}) {
  // "Missed" is already a confirmed outcome, so only open risks say how sure we are.
  const suffix =
    isPredicted !== undefined && risk !== "Safe" && risk !== "Confirmed Missed"
      ? isPredicted
        ? ", predicted"
        : ", confirmed"
      : "";

  return (
    <span
      className={`inline-flex h-[22px] flex-none items-center rounded px-2 text-xs font-medium whitespace-nowrap ${
        STYLES[risk] ?? "bg-active text-ink"
      }`}
    >
      {LABELS[risk] ?? risk}
      {suffix}
    </span>
  );
}

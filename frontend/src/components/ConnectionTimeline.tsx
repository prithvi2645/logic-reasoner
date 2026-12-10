import type { ConnectionAnalysis } from "../types";
import { time } from "./ui";

const minutes = (iso: string) => new Date(iso).getTime() / 60000;

export const requiredMinutes = (c: ConnectionAnalysis) =>
  c.minimum_connection_minutes + (c.terminal_transfer_required ? 15 : 0);

const inboundCancelled = (c: ConnectionAnalysis) => c.inbound_flight.status === "Cancelled";

/** One clock axis shared by every row, so rows compare by eye. */
export function timeDomain(list: ConnectionAnalysis[]): [number, number] {
  const points = list.flatMap((c) => {
    const departs = minutes(c.outbound_flight.scheduled_departure);
    if (inboundCancelled(c)) return [departs];
    const lands = minutes(c.inbound_flight.estimated_arrival);
    return [departs, lands, lands + requiredMinutes(c), minutes(c.inbound_flight.scheduled_arrival)];
  });
  const hour = (m: number, round: (x: number) => number) => {
    const offset = new Date(m * 60000).getTimezoneOffset();
    return round((m - offset) / 60) * 60 + offset;
  };
  return [hour(Math.min(...points) - 10, Math.floor), hour(Math.max(...points) + 10, Math.ceil)];
}

/** The verdict in minutes: how the time on hand compares with the time a transfer takes. */
export function marginText(c: ConnectionAnalysis) {
  if (inboundCancelled(c)) return "Inbound flight cancelled";
  const has = c.available_connection_minutes;
  const needs = requiredMinutes(c);
  if (has < 0) return `Lands ${-has} min too late`;
  return has < needs ? `${needs - has} min short` : `${has - needs} min to spare`;
}

/**
 * The transfer drawn on the clock: the bar starts when the passenger lands and is as long as
 * the transfer takes. Whatever reaches past the departure line is time they don't have.
 */
export function ConnectionTimeline({
  connection: c,
  domain: [start, end],
}: {
  connection: ConnectionAnalysis;
  domain: [number, number];
}) {
  const at = (m: number) => ((m - start) / (end - start)) * 100;
  const span = (from: number, to: number) => ({ left: `${at(from)}%`, width: `${at(to) - at(from)}%` });
  const departs = minutes(c.outbound_flight.scheduled_departure);
  const cancelled = inboundCancelled(c);
  const lands = minutes(c.inbound_flight.estimated_arrival);
  const scheduled = minutes(c.inbound_flight.scheduled_arrival);
  const ready = lands + requiredMinutes(c);
  const fits = Math.max(0, Math.min(ready, departs) - lands);
  const over = Math.max(0, ready - Math.max(lands, departs));
  const tone = c.risk_category === "Safe" ? "bg-good" : "bg-[#9aa09b]";

  const departure = `${c.outbound_flight.flight_number} departs ${time(c.outbound_flight.scheduled_departure)}`;
  const label = cancelled
    ? `${c.inbound_flight.flight_number} is cancelled. ${departure}.`
    : `Lands ${time(c.inbound_flight.estimated_arrival)}, transfer takes ${requiredMinutes(c)} minutes, ${departure}. ${marginText(c)}.`;

  return (
    <div className="relative block h-7 w-full" role="img" aria-label={label} title={label}>
      <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
      {!cancelled && (
        <>
          {lands > scheduled && (
            <span
              className="absolute top-[13px] border-t-2 border-dotted border-warn-mark"
              style={span(scheduled, lands)}
            />
          )}
          {fits > 0 && (
            <span
              className={`absolute top-2 h-3 ${tone} ${over ? "rounded-l-sm" : "rounded-sm"}`}
              style={span(lands, lands + fits)}
            />
          )}
          {over > 0 && (
            <span className="absolute top-2 h-3 rounded-r-sm bg-bad" style={span(ready - over, ready)} />
          )}
          <span
            className="absolute top-1.5 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-ink bg-white"
            style={{ left: `${at(lands)}%` }}
          />
        </>
      )}
      <span
        className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-ink"
        style={{ left: `${at(departs)}%` }}
      />
    </div>
  );
}

export function TimeAxis({ domain: [start, end] }: { domain: [number, number] }) {
  const hours = Math.round((end - start) / 60);
  const step = hours > 6 ? 2 : 1;
  const ticks = Array.from({ length: Math.floor(hours / step) + 1 }, (_, i) => start + i * step * 60);
  return (
    <div className="relative block h-4 text-[11px] text-muted" aria-hidden>
      {ticks.map((t) => {
        const left = ((t - start) / (end - start)) * 100;
        const shift = left < 4 ? "" : left > 96 ? "-translate-x-full" : "-translate-x-1/2";
        return (
          <span key={t} className={`absolute ${shift}`} style={{ left: `${left}%` }}>
            {new Date(t * 60000).toTimeString().slice(0, 5)}
          </span>
        );
      })}
    </div>
  );
}

export function TimelineKey() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-full border-[3px] border-ink" /> Lands
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-4 rounded-sm bg-[#9aa09b]" /> Transfer time needed
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-4 rounded-sm bg-bad" /> Runs past departure
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-3.5 w-[3px] rounded-full bg-ink" /> Next flight leaves
      </li>
    </ul>
  );
}

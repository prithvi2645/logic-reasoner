import { useEffect, useState } from "react";
import { api } from "../api";
import {
  ConnectionTimeline,
  TimeAxis,
  TimelineKey,
  marginText,
  requiredMinutes,
  timeDomain,
} from "../components/ConnectionTimeline";
import { ReasoningTimeline } from "../components/ReasoningTimeline";
import { RiskBadge } from "../components/RiskBadge";
import { Empty, ErrorNote, byUrgency, time } from "../components/ui";
import type { ConnectionAnalysis, FlightRecord } from "../types";

function Leg({ name, flight, detail }: { name: string; flight: FlightRecord; detail: string }) {
  return (
    <div className="pt-3">
      <div className="text-xs text-muted">{name}</div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <span className="id">{flight.flight_number}</span>
        <span>
          {flight.departure_airport} → {flight.arrival_airport}
        </span>
        <RiskBadge risk={flight.status} />
      </div>
      <div className="mt-1 text-sm text-muted">{detail}</div>
    </div>
  );
}

export function ConnectionIntelligencePage({ initialId }: { initialId?: string }) {
  const [connections, setConnections] = useState<ConnectionAnalysis[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [reasoningLoading, setReasoningLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getConnections(true)
      .then((data) => {
        const sorted = [...data].sort(byUrgency);
        setConnections(sorted);
        const wanted = sorted.find((c) => c.connection_id === initialId) ?? sorted[0];
        if (wanted) setSelectedId(wanted.connection_id);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [initialId]);

  const selected = connections.find((c) => c.connection_id === selectedId) ?? connections[0];

  const handleRunReasoning = async () => {
    if (!selected) return;
    setReasoningLoading(true);
    try {
      const updated = await api.reasonConnection(selected.connection_id);
      setConnections((prev) =>
        prev.map((c) => (c.connection_id === updated.connection_id ? updated : c))
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reasoning failed");
    } finally {
      setReasoningLoading(false);
    }
  };

  if (loading) return <div className="skeleton h-96" />;

  const domain = selected ? timeDomain([selected]) : null;

  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!selected && !error && <Empty>No connecting passengers are being monitored.</Empty>}

      {selected && domain && (
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav
            className="panel overflow-hidden max-lg:max-h-72 max-lg:overflow-y-auto"
            aria-label="Connections"
          >
            <ul className="divide-y divide-rule">
              {connections.map((conn) => {
                const on = selected.connection_id === conn.connection_id;
                return (
                  <li key={conn.connection_id}>
                    <button
                      onClick={() => setSelectedId(conn.connection_id)}
                      aria-pressed={on}
                      className={`w-full px-4 py-3 text-left ${on ? "bg-active" : "hover:bg-raised"}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {conn.passenger_name.replace(" (Demo)", "")}
                        </span>
                        <RiskBadge risk={conn.risk_category} />
                      </span>
                      <span className="mt-1 block text-xs text-muted">{conn.original_journey}</span>
                      <span className="block text-xs text-muted">{marginText(conn)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="min-w-0 space-y-6">
            <section className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-semibold">
                      {selected.passenger_name.replace(" (Demo)", "")}, {selected.original_journey}
                    </h2>
                    <RiskBadge risk={selected.risk_category} isPredicted={selected.is_predicted} />
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    <span className="font-mono">{selected.passenger_code}</span>, booking{" "}
                    <span className="font-mono">{selected.booking_reference}</span>, demo passenger
                  </p>
                </div>
                <button
                  onClick={handleRunReasoning}
                  disabled={reasoningLoading}
                  className="btn btn-primary"
                >
                  {reasoningLoading ? "Running…" : "Run reasoning again"}
                </button>
              </div>

              <div className="mt-5 rounded-lg bg-raised px-4 pt-3 pb-3">
                <p className="text-2xl">{marginText(selected)}</p>
                <div className="mt-3 px-1">
                  <ConnectionTimeline connection={selected} domain={domain} />
                  <div className="mt-1">
                    <TimeAxis domain={domain} />
                  </div>
                </div>
                <div className="mt-3">
                  <TimelineKey />
                </div>
              </div>

              <p className="mt-4 max-w-[70ch]">{selected.why_affected}</p>

              <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-rule py-3 sm:grid-cols-4">
                {[
                  ["Time to connect", `${selected.available_connection_minutes} min`],
                  [
                    selected.terminal_transfer_required ? "Needed, new terminal" : "Time needed",
                    `${requiredMinutes(selected)} min`,
                  ],
                  ["Spare at gate close", `${selected.boarding_buffer_minutes} min`],
                  ["Inbound delay", `${selected.delay_impact_minutes} min`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="mt-0.5 text-xl">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="grid gap-x-6 md:grid-cols-2">
                <Leg
                  name="Arriving on"
                  flight={selected.inbound_flight}
                  detail={`Estimated arrival ${time(selected.inbound_flight.estimated_arrival)}, terminal ${selected.inbound_flight.arrival_terminal.replace(/^T/, "")}`}
                />
                <Leg
                  name="Connecting to"
                  flight={selected.outbound_flight}
                  detail={`Departs ${time(selected.outbound_flight.scheduled_departure)}, gate closes ${time(selected.outbound_flight.boarding_close_time)}, terminal ${selected.outbound_flight.departure_terminal.replace(/^T/, "")}`}
                />
              </div>
            </section>

            <section className="panel p-5">
              <h2 className="panel-title">What to do next</h2>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                {selected.recommended_actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ol>

              {selected.sample_alternatives.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-semibold">Sample alternative flights</h3>
                  <p className="text-xs text-muted">Demo guidance, not confirmed bookable seats.</p>
                  <ul className="mt-2 divide-y divide-rule border-t border-rule">
                    {selected.sample_alternatives.map((alt) => (
                      <li
                        key={alt.flight_number}
                        className="flex flex-wrap justify-between gap-2 py-2.5"
                      >
                        <span>
                          <span className="id">{alt.flight_number}</span>
                          <span className="ml-3 text-muted">
                            {alt.airline}, {alt.route}
                          </span>
                        </span>
                        <span>
                          {time(alt.scheduled_departure)} → {time(alt.scheduled_arrival)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {selected.reasoning && (
              <section className="panel p-5">
                <h2 className="panel-title mb-4">How the engine got there</h2>
                <ReasoningTimeline reasoning={selected.reasoning} />
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

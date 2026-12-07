import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, BrainCircuit, Clock, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { ReasoningTimeline } from "../components/ReasoningTimeline";
import { RiskBadge } from "../components/RiskBadge";
import type { ConnectionAnalysis } from "../types";

export function ConnectionIntelligencePage() {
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
        setConnections(data);
        if (data.length > 0) setSelectedId(data[0].connection_id);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selected = connections.find((c) => c.connection_id === selectedId) ?? connections[0];

  const handleRunReasoning = async () => {
    if (!selected) return;
    setReasoningLoading(true);
    try {
      const updated = await api.reasonConnection(selected.connection_id);
      setConnections((prev) =>
        prev.map((c) => (c.connection_id === updated.connection_id ? updated : c))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reasoning execution failed");
    } finally {
      setReasoningLoading(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Monitored Connections ({connections.length})
          </div>
          {connections.map((conn) => (
            <button
              key={conn.connection_id}
              onClick={() => setSelectedId(conn.connection_id)}
              className={`w-full rounded-xl border p-4 text-left transition ${
                selected?.connection_id === conn.connection_id
                  ? "border-cyan-500 bg-white ring-2 ring-cyan-100"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {conn.inbound_flight.flight_number} &rarr; {conn.outbound_flight.flight_number}
                </span>
                <RiskBadge risk={conn.risk_category} isPredicted={conn.is_predicted} />
              </div>
              <div className="mt-1 text-xs font-medium text-slate-700">{conn.original_journey}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {conn.passenger_code} ({conn.booking_reference})
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {conn.available_connection_minutes}m avail / {conn.minimum_connection_minutes}m MCT
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-6 lg:col-span-2">
          {selected && (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-bold text-slate-900">
                        {selected.original_journey}
                      </h3>
                      <RiskBadge
                        risk={selected.risk_category}
                        isPredicted={selected.is_predicted}
                      />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Passenger <span className="font-semibold">{selected.passenger_name}</span> (
                      {selected.passenger_code} · PNR{" "}
                      <span className="font-mono">{selected.booking_reference}</span>)
                    </p>
                  </div>

                  <button
                    onClick={handleRunReasoning}
                    disabled={reasoningLoading}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    <BrainCircuit className="h-4 w-4 text-cyan-400" />
                    {reasoningLoading ? "Running Engine..." : "Run AI Reasoning Engine"}
                  </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Available Connection</div>
                    <div
                      className={`mt-1 font-mono text-lg font-bold ${
                        selected.available_connection_minutes < selected.minimum_connection_minutes
                          ? "text-rose-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {selected.available_connection_minutes} min
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Minimum Required (MCT)</div>
                    <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                      {selected.minimum_connection_minutes} min
                      {selected.terminal_transfer_required ? " (+15m)" : ""}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Gate Close Buffer</div>
                    <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                      {selected.boarding_buffer_minutes} min
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Inbound Delay Impact</div>
                    <div className="mt-1 font-mono text-lg font-bold text-amber-700">
                      +{selected.delay_impact_minutes} min
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 p-3.5 text-xs">
                    <div className="font-semibold text-slate-500">INBOUND LEG</div>
                    <div className="mt-1 flex items-center justify-between font-mono text-sm font-bold text-slate-900">
                      <span>
                        {selected.inbound_flight.flight_number} ({selected.inbound_flight.departure_airport}{" "}
                        &rarr; {selected.inbound_flight.arrival_airport})
                      </span>
                      <RiskBadge risk={selected.inbound_flight.status} />
                    </div>
                    <div className="mt-1.5 text-slate-600">
                      Est. Arrival: {selected.inbound_flight.estimated_arrival.slice(11, 16)} ·
                      Terminal {selected.inbound_flight.arrival_terminal}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3.5 text-xs">
                    <div className="font-semibold text-slate-500">OUTBOUND LEG</div>
                    <div className="mt-1 flex items-center justify-between font-mono text-sm font-bold text-slate-900">
                      <span>
                        {selected.outbound_flight.flight_number} ({selected.outbound_flight.departure_airport}{" "}
                        &rarr; {selected.outbound_flight.arrival_airport})
                      </span>
                      <RiskBadge risk={selected.outbound_flight.status} />
                    </div>
                    <div className="mt-1.5 text-slate-600">
                      Sched. Departure: {selected.outbound_flight.scheduled_departure.slice(11, 16)}{" "}
                      · Gate Closes: {selected.outbound_flight.boarding_close_time.slice(11, 16)} ·
                      Terminal {selected.outbound_flight.departure_terminal}
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    {selected.is_predicted ? (
                      <Clock className="h-4 w-4 text-amber-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    )}
                    Assessment ({selected.is_predicted ? "Predicted Risk" : "Confirmed Status"})
                  </div>
                  <p className="mt-1">{selected.why_affected}</p>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Recommended Next Steps
                  </div>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                    {selected.recommended_actions.map((action) => (
                      <li key={action} className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {selected.sample_alternatives.length > 0 && (
                  <div className="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50/50 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-900">
                      Sample Alternative Flights (Demo Guidance — Not Confirmed Bookable Inventory)
                    </div>
                    <div className="mt-2 space-y-2">
                      {selected.sample_alternatives.map((alt) => (
                        <div
                          key={alt.flight_number}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white px-3 py-2 text-xs border border-amber-100"
                        >
                          <div className="font-semibold text-slate-900">
                            {alt.flight_number} · {alt.airline} ({alt.route})
                          </div>
                          <div className="flex items-center gap-1 font-mono text-slate-600">
                            {alt.scheduled_departure.slice(11, 16)}{" "}
                            <ArrowRight className="h-3 w-3" /> {alt.scheduled_arrival.slice(11, 16)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selected.reasoning && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h4 className="mb-4 text-base font-bold text-slate-900">
                    Explainable AI Reasoning Trace (Modus Ponens &amp; Modus Tollens)
                  </h4>
                  <ReasoningTimeline reasoning={selected.reasoning} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}


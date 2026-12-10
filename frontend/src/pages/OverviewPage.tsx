import { useEffect, useState } from "react";
import { api } from "../api";
import {
  ConnectionTimeline,
  TimeAxis,
  TimelineKey,
  marginText,
  timeDomain,
} from "../components/ConnectionTimeline";
import { RiskBadge } from "../components/RiskBadge";
import { Empty, ErrorNote, RiskBar, StatStrip, byUrgency } from "../components/ui";
import type { ConnectionAnalysis, OverviewMetrics } from "../types";

interface OverviewPageProps {
  metrics: OverviewMetrics | null;
  loading: boolean;
  onNavigate: (page: string, target?: string) => void;
}

const ROW = "grid items-center gap-x-5 gap-y-1 md:grid-cols-[230px_minmax(0,1fr)_130px]";

export function OverviewPage({ metrics, loading, onNavigate }: OverviewPageProps) {
  const [connections, setConnections] = useState<ConnectionAnalysis[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getConnections(false)
      .then((data) => setConnections([...data].sort(byUrgency)))
      .catch((err: Error) => setError(err.message));
  }, []);

  if (!metrics) {
    return loading ? (
      <div className="space-y-6">
        <div className="skeleton h-28" />
        <div className="skeleton h-96" />
      </div>
    ) : (
      <Empty>No overview data yet.</Empty>
    );
  }

  const domain = connections?.length ? timeDomain(connections) : null;
  const delayed = metrics.disruption_trends
    .filter((f) => f.delayMinutes > 0)
    .sort((a, b) => b.delayMinutes - a.delayMinutes);
  const longest = delayed[0]?.delayMinutes ?? 1;
  const undelayed = metrics.disruption_trends.length - delayed.length;

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          {
            label: "Missed",
            value: metrics.confirmed_missed_connections,
            note: "connections, confirmed",
            tone: metrics.confirmed_missed_connections ? "bad" : undefined,
          },
          {
            label: "Critical",
            value: metrics.critical_connections,
            note: "connections, predicted",
            tone: metrics.critical_connections ? "bad" : undefined,
          },
          {
            label: "At risk",
            value: metrics.at_risk_connections,
            note: "tighter than the minimum",
            tone: metrics.at_risk_connections ? "warn" : undefined,
          },
          {
            label: "Passengers affected",
            value: metrics.affected_passengers,
            note: "need a follow-up",
          },
          {
            label: "Flights delayed",
            value: metrics.delayed_flights,
            note: `of ${metrics.total_monitored_flights}, plus ${metrics.cancelled_flights} cancelled`,
          },
        ]}
      />

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Will they make it?</h2>
          <TimelineKey />
        </div>
        <div className="px-5 pb-4">
          <RiskBar
            counts={Object.fromEntries(metrics.risk_distribution.map((r) => [r.name, r.value]))}
          />
        </div>
        {error && (
          <div className="px-5 pb-4">
            <ErrorNote>Couldn't load connections. {error}</ErrorNote>
          </div>
        )}
        {!connections && !error && <div className="skeleton mx-5 mb-5 h-64" />}
        {connections && domain && (
          <>
            <ul>
              {connections.map((c) => (
                <li key={c.connection_id} className="border-t border-rule">
                  <button
                    onClick={() => onNavigate("connections", c.connection_id)}
                    className={`${ROW} w-full px-5 py-2 text-left transition-colors hover:bg-raised`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {c.passenger_name.replace(" (Demo)", "")}
                        </span>
                        <span className="block truncate font-mono text-xs text-muted">
                          {c.inbound_flight.flight_number} → {c.outbound_flight.flight_number}
                        </span>
                      </span>
                      <RiskBadge risk={c.risk_category} />
                    </span>
                    <ConnectionTimeline connection={c} domain={domain} />
                    <span className="text-xs text-muted md:text-right">{marginText(c)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className={`${ROW} border-t border-rule px-5 py-2 max-md:hidden`}>
              <span />
              <TimeAxis domain={domain} />
              <span />
            </div>
          </>
        )}
        {connections?.length === 0 && (
          <div className="px-5 pb-5">
            <Empty>No connecting passengers are being monitored.</Empty>
          </div>
        )}
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Recent disruptions</h2>
            <button onClick={() => onNavigate("flights")} className="link">
              All flights
            </button>
          </div>
          <ul>
            {metrics.recent_disruptions.map((flight) => (
              <li
                key={flight.flight_number}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule px-5 py-3"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="id">{flight.flight_number}</span>
                    <span className="text-xs text-muted">
                      {flight.airline}, {flight.departure_airport} → {flight.arrival_airport}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {flight.disruption_reason || "Schedule update"}
                  </p>
                </div>
                <RiskBadge risk={flight.status} />
                <button
                  onClick={() => onNavigate("flights", flight.flight_number)}
                  className="btn"
                  aria-label={`View flight ${flight.flight_number}`}
                >
                  View
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Delay by flight</h2>
              <span className="text-xs text-muted">minutes</span>
            </div>
            <ul className="space-y-2.5 px-5 pb-4">
              {delayed.map((f) => (
                <li
                  key={f.flight}
                  className="grid grid-cols-[64px_minmax(0,1fr)_32px] items-center gap-3"
                >
                  <button
                    onClick={() => onNavigate("flights", f.flight)}
                    className="id text-left hover:underline"
                    title={f.route}
                  >
                    {f.flight}
                  </button>
                  <span className="h-2.5">
                    <span
                      className="block h-full rounded-sm bg-warn-mark"
                      style={{ width: `${(f.delayMinutes / longest) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-sm">{f.delayMinutes}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-rule px-5 py-3 text-xs text-muted">
              {undelayed} other flights show no delay.
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Latest reasoning</h2>
              <button onClick={() => onNavigate("connections")} className="link">
                All connections
              </button>
            </div>
            <ul>
              {metrics.recent_insights.map((insight) => (
                <li key={insight.connection_id} className="border-t border-rule">
                  <button
                    onClick={() => onNavigate("connections", insight.connection_id)}
                    className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-3 text-left hover:bg-raised"
                    title={insight.conclusion.replace(/_/g, " ")}
                  >
                    <span className="min-w-0">
                      <span className="id block">{insight.title}</span>
                      <span className="text-xs text-muted">{insight.steps_count} proof steps</span>
                    </span>
                    <RiskBadge risk={insight.risk} isPredicted={insight.is_predicted} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

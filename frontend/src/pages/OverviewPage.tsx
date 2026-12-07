import {
  AlertCircle,
  ArrowRight,
  Clock,
  Plane,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OverviewMetrics } from "../types";
import { RiskBadge } from "../components/RiskBadge";

interface OverviewPageProps {
  metrics: OverviewMetrics | null;
  loading: boolean;
  onNavigate: (page: string, flightNumber?: string) => void;
}

export function OverviewPage({ metrics, loading, onNavigate }: OverviewPageProps) {
  if (loading || !metrics) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    );
  }

  const kpis = [
    {
      label: "Monitored Flights",
      value: metrics.total_monitored_flights,
      sub: `${metrics.on_time_flights} on time · ${metrics.cancelled_flights} cancelled`,
      icon: Plane,
      accent: "text-cyan-600 bg-cyan-50",
    },
    {
      label: "Delayed Flights",
      value: metrics.delayed_flights,
      sub: "Active schedule deviations",
      icon: Clock,
      accent: "text-amber-600 bg-amber-50",
    },
    {
      label: "At-Risk Connections",
      value: metrics.at_risk_connections,
      sub: "Below effective MCT",
      icon: AlertCircle,
      accent: "text-amber-600 bg-amber-50",
    },
    {
      label: "Critical / Missed",
      value: metrics.critical_connections + metrics.confirmed_missed_connections,
      sub: `${metrics.critical_connections} predicted · ${metrics.confirmed_missed_connections} confirmed`,
      icon: ShieldAlert,
      accent: "text-rose-600 bg-rose-50",
    },
    {
      label: "Affected Passengers",
      value: metrics.affected_passengers,
      sub: "Demo itineraries requiring review",
      icon: Users,
      accent: "text-blue-600 bg-blue-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-cyan-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <span className={`rounded-lg p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                {card.value}
              </div>
              <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Flight Disruption Delay Profile
              </h3>
              <p className="text-xs text-slate-500">
                Delay duration (minutes) across monitored flights
              </p>
            </div>
            <button
              onClick={() => onNavigate("flights")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Inspect Flights <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.disruption_trends}>
                <XAxis dataKey="flight" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit="m" />
                <Tooltip
                  formatter={(value: number) => [`${value} min`, "Delay"]}
                  labelFormatter={(label) => `Flight ${label}`}
                />
                <Bar dataKey="delayMinutes" radius={[6, 6, 0, 0]} fill="#0284c7" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Connection Risk Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Predicted vs confirmed connection outcomes
            </p>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.risk_distribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={72}
                  paddingAngle={3}
                >
                  {metrics.risk_distribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {metrics.risk_distribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Recent Flight Disruptions</h3>
            <button
              onClick={() => onNavigate("flights")}
              className="text-xs font-semibold text-cyan-700 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {metrics.recent_disruptions.map((flight) => (
              <div
                key={flight.flight_number}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {flight.flight_number}
                    </span>
                    <span className="text-xs text-slate-500">
                      {flight.airline} · {flight.departure_airport} &rarr; {flight.arrival_airport}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {flight.disruption_reason || "Operational schedule update"}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <RiskBadge risk={flight.status} />
                  <button
                    onClick={() => onNavigate("flights", flight.flight_number)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-cyan-400 hover:text-cyan-700"
                  >
                    Analyse
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-600" />
              <h3 className="text-base font-semibold text-slate-900">Recent AI-Generated Insights</h3>
            </div>
            <button
              onClick={() => onNavigate("connections")}
              className="text-xs font-semibold text-cyan-700 hover:underline"
            >
              Connection Intel
            </button>
          </div>
          <div className="space-y-3">
            {metrics.recent_insights.map((insight) => (
              <div
                key={insight.connection_id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{insight.title}</span>
                  <RiskBadge risk={insight.risk} isPredicted={insight.is_predicted} />
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{insight.conclusion}</p>
                <div className="mt-2 text-[11px] font-medium text-cyan-700">
                  Verified across {insight.steps_count} Modus Ponens / Modus Tollens steps
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


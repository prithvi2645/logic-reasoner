import { useEffect, useState } from "react";
import { ArrowRight, Clock, Plane, Search } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/RiskBadge";
import type { FlightRecord } from "../types";

interface LiveFlightsPageProps {
  initialFlightNumber?: string;
  onAnalyseConnections: () => void;
}

export function LiveFlightsPage({
  initialFlightNumber,
  onAnalyseConnections,
}: LiveFlightsPageProps) {
  const [flights, setFlights] = useState<FlightRecord[]>([]);
  const [allFlights, setAllFlights] = useState<FlightRecord[]>([]);
  const [search, setSearch] = useState(initialFlightNumber ?? "");
  const [airline, setAirline] = useState("All");
  const [status, setStatus] = useState("All");
  const [airport, setAirport] = useState("All");
  const [selected, setSelected] = useState<FlightRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getFlights({}).then(setAllFlights).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialFlightNumber) {
      setSearch(initialFlightNumber);
    }
  }, [initialFlightNumber]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getFlights({ search, airline, status, airport })
      .then((data) => {
        if (!active) return;
        setFlights(data);
        setSelected((prev) =>
          prev ? data.find((d) => d.flight_number === prev.flight_number) ?? data[0] ?? null : data[0] ?? null
        );
        setError(null);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, airline, status, airport]);

  const airlines = ["All", ...Array.from(new Set(allFlights.map((f) => f.airline))).sort()];
  const statuses = ["All", "On Time", "Delayed", "Landed", "Cancelled"];
  const airports = [
    "All",
    ...Array.from(
      new Set(allFlights.flatMap((f) => [f.departure_airport, f.arrival_airport]))
    ).sort(),
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search flight #, airline, airport..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-cyan-500 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={airline}
            onChange={(e) => setAirline(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-cyan-500 focus:bg-white focus:outline-none"
          >
            {airlines.map((a) => (
              <option key={a} value={a}>
                Airline: {a}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-cyan-500 focus:bg-white focus:outline-none"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
          <select
            value={airport}
            onChange={(e) => setAirport(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-cyan-500 focus:bg-white focus:outline-none"
          >
            {airports.map((ap) => (
              <option key={ap} value={ap}>
                Airport: {ap}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Flight</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Departure (Sched / Est)</th>
                  <th className="px-4 py-3">Arrival (Sched / Est)</th>
                  <th className="px-4 py-3">Delay</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Loading flights...
                    </td>
                  </tr>
                ) : flights.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No flights match your active filters.
                    </td>
                  </tr>
                ) : (
                  flights.map((f) => (
                    <tr
                      key={f.flight_number}
                      onClick={() => setSelected(f)}
                      className={`cursor-pointer transition hover:bg-slate-50 ${
                        selected?.flight_number === f.flight_number ? "bg-cyan-50/40" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-slate-900">{f.flight_number}</div>
                        <div className="text-xs text-slate-500">{f.airline}</div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {f.departure_airport} &rarr; {f.arrival_airport}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        <div>{f.scheduled_departure.slice(11, 16)}</div>
                        <div className="text-slate-900 font-semibold">
                          {f.estimated_departure.slice(11, 16)}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        <div>{f.scheduled_arrival.slice(11, 16)}</div>
                        <div className="text-slate-900 font-semibold">
                          {f.estimated_arrival.slice(11, 16)}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {f.delay_minutes > 0 ? (
                          <span className="font-semibold text-amber-700">+{f.delay_minutes}m</span>
                        ) : (
                          <span className="text-slate-400">0m</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <RiskBadge risk={f.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(f);
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:text-cyan-700"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Plane className="h-4 w-4 text-cyan-600" />
                    <span className="font-mono text-lg font-bold text-slate-900">
                      {selected.flight_number}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {selected.airline} · Source: {selected.data_source.toUpperCase()}
                  </p>
                </div>
                <RiskBadge risk={selected.status} />
              </div>

              <div className="rounded-lg bg-slate-900 p-4 text-white">
                <div className="flex items-center justify-between text-lg font-bold">
                  <span>
                    {selected.departure_airport}{" "}
                    <span className="text-xs font-normal text-cyan-300">
                      ({selected.departure_terminal})
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  <span>
                    {selected.arrival_airport}{" "}
                    <span className="text-xs font-normal text-cyan-300">
                      ({selected.arrival_terminal})
                    </span>
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  {selected.is_arrival_confirmed
                    ? "Arrival confirmed in system"
                    : "Estimated times (predicted telemetry)"}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-slate-500">Scheduled Dep</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                    {selected.scheduled_departure.slice(11, 16)}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-slate-500">Estimated Dep</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                    {selected.estimated_departure.slice(11, 16)}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-slate-500">Scheduled Arr</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                    {selected.scheduled_arrival.slice(11, 16)}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-slate-500">Estimated Arr</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                    {selected.estimated_arrival.slice(11, 16)}
                  </dd>
                </div>
              </dl>

              {selected.disruption_reason && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <span className="font-semibold">Disruption Cause: </span>
                  {selected.disruption_reason}
                </div>
              )}

              <button
                onClick={onAnalyseConnections}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Analyse Connecting Flights & AI Impact
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a flight to inspect telemetry.</p>
          )}
        </div>
      </div>
    </div>
  );
}


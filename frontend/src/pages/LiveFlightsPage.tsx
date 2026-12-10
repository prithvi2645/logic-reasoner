import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/RiskBadge";
import { ErrorNote, time } from "../components/ui";
import type { FlightRecord } from "../types";

interface LiveFlightsPageProps {
  initialFlightNumber?: string;
  onAnalyseConnections: () => void;
}

function Times({ scheduled, estimated }: { scheduled: string; estimated: string }) {
  const changed = time(scheduled) !== time(estimated);
  return (
    <span className="whitespace-nowrap">
      <span className={changed ? "font-semibold" : ""}>{time(estimated)}</span>
      {changed && <s className="ml-2 text-xs text-muted">{time(scheduled)}</s>}
    </span>
  );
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

  const filters = [
    { name: "Airline", all: "All airlines", value: airline, set: setAirline, options: airlines },
    { name: "Status", all: "All statuses", value: status, set: setStatus, options: statuses },
    { name: "Airport", all: "All airports", value: airport, set: setAirport, options: airports },
  ];
  const terminal = (t: string) => t.replace(/^T/, "");

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative sm:col-span-3 lg:col-span-1">
          <span className="sr-only">Search flights</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Flight number, airline or airport"
            className="field pl-9!"
          />
        </label>
        {filters.map((f) => (
          <select
            key={f.name}
            aria-label={f.name}
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
            className="field"
          >
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o === "All" ? f.all : o}
              </option>
            ))}
          </select>
        ))}
      </div>

      {error && <ErrorNote>Couldn't load flights. {error}</ErrorNote>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="panel overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Flight</th>
                <th className="th">Route</th>
                <th className="th max-sm:hidden">Departs</th>
                <th className="th max-sm:hidden">Arrives</th>
                <th className="th text-right! max-md:hidden">Delay</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                flights.map((f) => {
                  const on = selected?.flight_number === f.flight_number;
                  return (
                    <tr
                      key={f.flight_number}
                      onClick={() => setSelected(f)}
                      className={`cursor-pointer ${on ? "bg-active" : "hover:bg-raised"}`}
                    >
                      <td className="td">
                        <button className="id whitespace-nowrap" aria-pressed={on}>
                          {f.flight_number}
                        </button>
                        <div className="text-xs text-muted">{f.airline}</div>
                      </td>
                      <td className="td whitespace-nowrap">
                        {f.departure_airport} → {f.arrival_airport}
                      </td>
                      <td className="td max-sm:hidden">
                        <Times scheduled={f.scheduled_departure} estimated={f.estimated_departure} />
                      </td>
                      <td className="td max-sm:hidden">
                        <Times scheduled={f.scheduled_arrival} estimated={f.estimated_arrival} />
                      </td>
                      <td className="td text-right whitespace-nowrap max-md:hidden">
                        {f.delay_minutes > 0 ? (
                          <span className="font-semibold text-warn">+{f.delay_minutes} min</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="td">
                        <RiskBadge risk={f.status} />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          <p className="border-t border-rule px-5 py-3 text-xs text-muted">
            {loading
              ? "Loading flights…"
              : flights.length === 0
                ? "No flights match these filters."
                : `${flights.length} of ${allFlights.length || flights.length} flights`}
          </p>
        </div>

        <aside className="panel p-5" aria-label="Selected flight">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-mono text-lg font-medium">{selected.flight_number}</h2>
                  <p className="text-xs text-muted">
                    {selected.airline}, {selected.data_source} data
                  </p>
                </div>
                <RiskBadge risk={selected.status} />
              </div>

              <div className="flex items-center justify-between rounded-lg bg-raised px-4 py-3">
                <div>
                  <div className="text-2xl font-semibold">{selected.departure_airport}</div>
                  <div className="text-xs text-muted">
                    Terminal {terminal(selected.departure_terminal)}
                  </div>
                </div>
                <div className="mx-4 flex-1 border-t-2 border-dotted border-control" />
                <div className="text-right">
                  <div className="text-2xl font-semibold">{selected.arrival_airport}</div>
                  <div className="text-xs text-muted">
                    Terminal {terminal(selected.arrival_terminal)}
                  </div>
                </div>
              </div>

              <dl className="divide-y divide-rule">
                {[
                  ["Scheduled departure", time(selected.scheduled_departure)],
                  ["Estimated departure", time(selected.estimated_departure)],
                  ["Scheduled arrival", time(selected.scheduled_arrival)],
                  ["Estimated arrival", time(selected.estimated_arrival)],
                  ["Arrival", selected.is_arrival_confirmed ? "Confirmed" : "Estimate only"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>

              {selected.disruption_reason && (
                <p className="rounded-lg bg-warn-bg px-3 py-2.5 text-sm text-warn">
                  {selected.disruption_reason}
                </p>
              )}

              <button onClick={onAnalyseConnections} className="btn btn-primary w-full">
                Check connecting passengers
              </button>
            </div>
          ) : (
            <p className="text-muted">Select a flight to see its times and terminals.</p>
          )}
        </aside>
      </div>
    </div>
  );
}

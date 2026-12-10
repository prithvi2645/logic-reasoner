import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/RiskBadge";
import { Empty, ErrorNote, byUrgency, time } from "../components/ui";
import type { PassengerImpact } from "../types";

const RISKS = [
  ["All", "All"],
  ["Confirmed Missed", "Missed"],
  ["Critical", "Critical"],
  ["At Risk", "At risk"],
  ["Safe", "Safe"],
];

export function PassengerImpactPage() {
  const [passengers, setPassengers] = useState<PassengerImpact[]>([]);
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPassengers({ search, risk })
      .then((data) => {
        if (active) {
          setPassengers([...data].sort(byUrgency));
          setError(null);
        }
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
  }, [search, risk]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search passengers</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, passenger ID, booking reference or route"
            className="field pl-9!"
          />
        </label>
        <div className="flex gap-1 overflow-x-auto p-0.5" role="group" aria-label="Filter by risk">
          {RISKS.map(([value, label]) => (
            <button
              key={value}
              onClick={() => setRisk(value)}
              aria-pressed={risk === value}
              className={`btn flex-none ${risk === value ? "btn-primary" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorNote>Couldn't load passengers. {error}</ErrorNote>}

      {loading ? (
        <div className="skeleton h-64" />
      ) : passengers.length === 0 ? (
        <Empty>No passengers match this search.</Empty>
      ) : (
        <ul className="panel divide-y divide-line">
          {passengers.map((pax) => (
            <li
              key={pax.passenger_code}
              className="grid gap-x-8 gap-y-3 p-5 lg:grid-cols-[210px_minmax(0,1fr)_minmax(0,1fr)]"
            >
              <div>
                <h2 className="text-base font-semibold">
                  {pax.display_name.replace(" (Demo)", "")}
                </h2>
                <p className="font-mono text-xs text-muted">
                  {pax.passenger_code} · {pax.booking_reference}
                </p>
                <div className="mt-2">
                  <RiskBadge risk={pax.risk_category} isPredicted={pax.is_predicted} />
                </div>
              </div>
              <div>
                <p className="font-medium">{pax.original_journey}</p>
                <p className="font-mono text-xs text-muted">{pax.connecting_flights}</p>
                <p className="mt-2 text-sm text-muted">{pax.why_affected}</p>
              </div>
              <div>
                <p className="text-xs text-muted">What to do</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
                  {pax.recommended_actions.map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
                {pax.sample_alternatives.length > 0 && (
                  <p className="mt-2 text-xs text-muted">
                    Sample alternative:{" "}
                    <span className="font-mono font-medium text-ink">
                      {pax.sample_alternatives[0].flight_number}
                    </span>{" "}
                    at {time(pax.sample_alternatives[0].scheduled_departure)} (demo only)
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

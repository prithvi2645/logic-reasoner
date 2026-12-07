import { useEffect, useState } from "react";
import { Search, ShieldCheck, Users } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/RiskBadge";
import type { PassengerImpact } from "../types";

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
          setPassengers(data);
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

  const risks = ["All", "Critical", "At Risk", "Confirmed Missed", "Safe"];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by passenger ID, name, PNR booking ref, or route..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-cyan-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {risks.map((item) => (
              <button
                key={item}
                onClick={() => setRisk(item)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  risk === item
                    ? "bg-slate-900 text-cyan-300"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : passengers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No passenger itineraries match your search.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {passengers.map((pax) => (
            <div
              key={pax.passenger_code}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-slate-100 p-2 text-slate-700">
                      <Users className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {pax.display_name}{" "}
                        <span className="font-mono text-xs font-normal text-slate-500">
                          ({pax.passenger_code})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Booking Ref:{" "}
                        <span className="font-mono font-semibold text-slate-700">
                          {pax.booking_reference}
                        </span>
                      </div>
                    </div>
                  </div>
                  <RiskBadge risk={pax.risk_category} isPredicted={pax.is_predicted} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-500">Original Journey</span>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      {pax.original_journey}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Connecting Legs</span>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                      {pax.connecting_flights}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">{pax.why_affected}</p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Recommended Actions
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {pax.recommended_actions.map((act) => (
                    <li key={act} className="flex items-start gap-1.5">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
                {pax.sample_alternatives.length > 0 && (
                  <div className="mt-2.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                    Sample alternative: <b>{pax.sample_alternatives[0].flight_number}</b> (
                    {pax.sample_alternatives[0].scheduled_departure.slice(11, 16)}) — demo guidance
                    only
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


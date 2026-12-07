import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, Activity } from "lucide-react";
import { api } from "../api";
import type { ReportsSummary } from "../types";

export function ReportsPage() {
  const [report, setReport] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getReports()
      .then((data) => {
        setReport(data);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }

  if (error || !report) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error ?? "Unable to load reports."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-cyan-50 p-2.5 text-cyan-700">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Operational Disruption &amp; AI Audit Report
            </h3>
            <p className="text-xs text-slate-500">
              Live summary computed from {report.data_mode.provider_name}
            </p>
          </div>
        </div>

        <a
          href={api.getCsvReportUrl()}
          download="flightwise_disruption_report.csv"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Download className="h-4 w-4 text-cyan-400" />
          Download CSV Report
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Disruptions</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{report.total_disruptions}</div>
          <div className="mt-1 text-xs text-slate-500">
            Out of {report.total_flights} monitored flights
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase text-slate-500">Average Delay</div>
          <div className="mt-2 text-3xl font-bold text-amber-700">
            {report.average_delay_minutes}m
          </div>
          <div className="mt-1 text-xs text-slate-500">Max delay: {report.max_delay_minutes}m</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase text-slate-500">Affected Passengers</div>
          <div className="mt-2 text-3xl font-bold text-rose-600">{report.affected_passengers}</div>
          <div className="mt-1 text-xs text-slate-500">
            Out of {report.total_passengers} connecting itineraries
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase text-slate-500">AI Inference Runs</div>
          <div className="mt-2 text-3xl font-bold text-cyan-700">{report.total_inference_runs}</div>
          <div className="mt-1 text-xs text-slate-500">Audited forward-chaining executions</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-700">
          Connection Risk Breakdown
        </h4>
        <div className="grid gap-3 sm:grid-cols-4">
          {Object.entries(report.risk_breakdown).map(([category, count]) => (
            <div key={category} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-500">{category}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{count}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-600" />
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700">
            Recent Inference Activity Log
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">Timestamp</th>
                <th className="px-3 py-2.5">Context</th>
                <th className="px-3 py-2.5">Facts / Rules</th>
                <th className="px-3 py-2.5">Derived</th>
                <th className="px-3 py-2.5">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.inference_logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-3 py-2.5 font-mono text-slate-500">{log.created_at}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{log.context_label}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-600">
                    {log.facts_count}F / {log.rules_count}R
                  </td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-emerald-700">
                    +{log.derived_count}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


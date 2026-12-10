import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "../api";
import { Empty, ErrorNote, RiskBar, StatStrip } from "../components/ui";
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

  if (loading) return <div className="skeleton h-96" />;

  if (error || !report) {
    return <ErrorNote>Couldn't load the report. {error}</ErrorNote>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Computed from the {report.data_mode.provider_name}.</p>
        <a
          href={api.getCsvReportUrl()}
          download="flightwise_disruption_report.csv"
          className="btn btn-primary"
        >
          <Download className="h-4 w-4" />
          Download CSV
        </a>
      </div>

      <StatStrip
        stats={[
          {
            label: "Disrupted flights",
            value: report.total_disruptions,
            note: `of ${report.total_flights} monitored`,
          },
          {
            label: "Average delay",
            value: `${report.average_delay_minutes} min`,
            note: `longest ${report.max_delay_minutes} min`,
          },
          {
            label: "Passengers affected",
            value: report.affected_passengers,
            note: `of ${report.total_passengers} with connections`,
          },
          {
            label: "Reasoning runs",
            value: report.total_inference_runs,
            note: "kept in the audit log",
          },
        ]}
      />

      <section className="panel p-5">
        <h2 className="panel-title mb-3">Connection outcomes</h2>
        <RiskBar counts={report.risk_breakdown} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Reasoning log</h2>
          <span className="text-xs text-muted">{report.inference_logs.length} most recent</span>
        </div>
        {report.inference_logs.length === 0 ? (
          <div className="px-5 pb-5">
            <Empty>No reasoning runs yet.</Empty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">When</th>
                  <th className="th">Context</th>
                  <th className="th text-right!">Facts</th>
                  <th className="th text-right!">Rules</th>
                  <th className="th text-right!">Derived</th>
                  <th className="th">Summary</th>
                </tr>
              </thead>
              <tbody>
                {report.inference_logs.map((log) => (
                  <tr key={log.id}>
                    <td className="td whitespace-nowrap text-muted">
                      {log.created_at.replace("T", " ").slice(0, 16)}
                    </td>
                    <td className="td min-w-40 font-medium">{log.context_label}</td>
                    <td className="td text-right">{log.facts_count}</td>
                    <td className="td text-right">{log.rules_count}</td>
                    <td className="td text-right">{log.derived_count}</td>
                    <td className="td min-w-72 break-words text-muted">
                      <span className="line-clamp-2" title={log.summary.replace(/_/g, " ")}>
                        {log.summary.replace(/_/g, " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

import type {
  ConnectionAnalysis,
  FlightRecord,
  OverviewMetrics,
  PassengerImpact,
  PlaygroundResponse,
  ReportsSummary,
} from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getOverview: () => requestJson<OverviewMetrics>("/api/overview"),

  getFlights: (params: {
    search?: string;
    airline?: string;
    status?: string;
    airport?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.airline && params.airline !== "All") qs.set("airline", params.airline);
    if (params.status && params.status !== "All") qs.set("status", params.status);
    if (params.airport && params.airport !== "All") qs.set("airport", params.airport);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<FlightRecord[]>(`/api/flights${suffix}`);
  },

  getConnections: (includeReasoning = false) =>
    requestJson<ConnectionAnalysis[]>(
      `/api/connections?include_reasoning=${includeReasoning ? "true" : "false"}`
    ),

  reasonConnection: (connectionId: string) =>
    requestJson<ConnectionAnalysis>(
      `/api/connections/${encodeURIComponent(connectionId)}/reason`,
      { method: "POST" }
    ),

  getPassengers: (params: { search?: string; risk?: string }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.risk && params.risk !== "All") qs.set("risk", params.risk);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<PassengerImpact[]>(`/api/passengers${suffix}`);
  },

  evaluateReasoning: (premisesText: string, queryGoal?: string, contextLabel = "AI Playground") =>
    requestJson<PlaygroundResponse>("/api/reasoning/evaluate", {
      method: "POST",
      body: JSON.stringify({
        premises_text: premisesText,
        query_goal: queryGoal?.trim() || null,
        context_label: contextLabel,
      }),
    }),

  getReports: () => requestJson<ReportsSummary>("/api/reports"),

  getCsvReportUrl: () => `${API_BASE}/api/reports/csv`,
};


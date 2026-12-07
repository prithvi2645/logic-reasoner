export type RiskCategory = "Safe" | "At Risk" | "Critical" | "Confirmed Missed";

export interface DataModeStatus {
  mode: "demo" | "live";
  api_configured: boolean;
  provider_name: string;
  message: string;
}

export interface FlightRecord {
  id: number;
  flight_number: string;
  airline: string;
  departure_airport: string;
  arrival_airport: string;
  departure_terminal: string;
  arrival_terminal: string;
  scheduled_departure: string;
  estimated_departure: string;
  scheduled_arrival: string;
  estimated_arrival: string;
  boarding_close_time: string;
  status: string;
  delay_minutes: number;
  is_arrival_confirmed: boolean;
  is_operating_confirmed: boolean;
  disruption_reason: string;
  data_source: string;
}

export interface AlternativeFlightSample {
  flight_number: string;
  airline: string;
  route: string;
  scheduled_departure: string;
  scheduled_arrival: string;
  note: string;
  is_sample_recommendation: boolean;
}

export interface TraceStep {
  number: number;
  rule_name: string;
  rule_used: string;
  fact_used: string;
  derived: string;
  explanation: string;
}

export interface Contradiction {
  atom: string;
  positive: string;
  negative: string;
  positive_source: string;
  negative_source: string;
  message: string;
}

export interface QueryVerdict {
  goal: string;
  verdict: string;
  explanation: string;
  proof_path: TraceStep[];
}

export interface ReasoningAnalysis {
  initial_facts: string[];
  rules_applied: string[];
  derived_facts: string[];
  all_facts: string[];
  trace: TraceStep[];
  contradictions: Contradiction[];
  query_result: QueryVerdict | null;
  final_conclusion: string;
}

export interface ConnectionAnalysis {
  connection_id: string;
  passenger_code: string;
  passenger_name: string;
  booking_reference: string;
  original_journey: string;
  inbound_flight: FlightRecord;
  outbound_flight: FlightRecord;
  available_connection_minutes: number;
  minimum_connection_minutes: number;
  boarding_buffer_minutes: number;
  delay_impact_minutes: number;
  terminal_transfer_required: boolean;
  is_predicted: boolean;
  risk_category: RiskCategory;
  connection_status_label: string;
  why_affected: string;
  recommended_actions: string[];
  sample_alternatives: AlternativeFlightSample[];
  reasoning: ReasoningAnalysis | null;
}

export interface PassengerImpact {
  passenger_code: string;
  display_name: string;
  booking_reference: string;
  original_journey: string;
  connecting_flights: string;
  inbound_flight_number: string;
  outbound_flight_number: string;
  connection_status: string;
  risk_category: RiskCategory;
  available_connection_minutes: number;
  minimum_connection_minutes: number;
  is_predicted: boolean;
  why_affected: string;
  recommended_actions: string[];
  sample_alternatives: AlternativeFlightSample[];
}

export interface OverviewMetrics {
  data_mode: DataModeStatus;
  total_monitored_flights: number;
  delayed_flights: number;
  cancelled_flights: number;
  on_time_flights: number;
  at_risk_connections: number;
  critical_connections: number;
  confirmed_missed_connections: number;
  safe_connections: number;
  affected_passengers: number;
  disruption_trends: {
    flight: string;
    route: string;
    delayMinutes: number;
    status: string;
  }[];
  risk_distribution: {
    name: string;
    value: number;
    color: string;
  }[];
  recent_disruptions: FlightRecord[];
  recent_insights: {
    connection_id: string;
    title: string;
    risk: RiskCategory;
    is_predicted: boolean;
    conclusion: string;
    steps_count: number;
  }[];
}

export interface PlaygroundResponse {
  valid: boolean;
  errors: string[];
  reasoning: ReasoningAnalysis | null;
}

export interface InferenceLog {
  id: number;
  created_at: string;
  context_label: string;
  facts_count: number;
  rules_count: number;
  derived_count: number;
  contradictions_count: number;
  summary: string;
}

export interface ReportsSummary {
  data_mode: DataModeStatus;
  total_flights: number;
  total_disruptions: number;
  average_delay_minutes: number;
  max_delay_minutes: number;
  risk_breakdown: Record<string, number>;
  total_passengers: number;
  affected_passengers: number;
  total_inference_runs: number;
  inference_logs: InferenceLog[];
}


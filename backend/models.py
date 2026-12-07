"""Pydantic domain and API schemas for FlightWise."""

from __future__ import annotations

from typing import Literal as TypingLiteral

from pydantic import BaseModel, Field

FlightStatus = TypingLiteral["On Time", "Delayed", "Cancelled", "Landed", "Boarding"]
RiskCategory = TypingLiteral["Safe", "At Risk", "Critical", "Confirmed Missed"]


class FlightRecord(BaseModel):
    """Monitored flight information."""

    id: int
    flight_number: str
    airline: str
    departure_airport: str
    arrival_airport: str
    departure_terminal: str
    arrival_terminal: str
    scheduled_departure: str
    estimated_departure: str
    scheduled_arrival: str
    estimated_arrival: str
    boarding_close_time: str
    status: str
    delay_minutes: int
    is_arrival_confirmed: bool
    is_operating_confirmed: bool
    disruption_reason: str = ""
    data_source: str = "demo"


class AlternativeFlightSample(BaseModel):
    """Sample alternative itinerary (explicitly non-bookable demo guidance)."""

    flight_number: str
    airline: str
    route: str
    scheduled_departure: str
    scheduled_arrival: str
    note: str
    is_sample_recommendation: bool = True


class TraceStepDTO(BaseModel):
    """One explainable inference step."""

    number: int
    rule_name: str
    rule_used: str
    fact_used: str
    derived: str
    explanation: str


class ContradictionDTO(BaseModel):
    """Detected logical contradiction."""

    atom: str
    positive: str
    negative: str
    positive_source: str
    negative_source: str
    message: str


class QueryVerdictDTO(BaseModel):
    """Goal query verdict with minimal proof path."""

    goal: str
    verdict: str
    explanation: str
    proof_path: list[TraceStepDTO] = Field(default_factory=list)


class ReasoningAnalysisDTO(BaseModel):
    """Structured output from the Modus Ponens / Modus Tollens engine."""

    initial_facts: list[str]
    rules_applied: list[str]
    derived_facts: list[str]
    all_facts: list[str]
    trace: list[TraceStepDTO]
    contradictions: list[ContradictionDTO]
    query_result: QueryVerdictDTO | None = None
    final_conclusion: str


class ConnectionAnalysisDTO(BaseModel):
    """Connecting flight risk calculation and AI explanation."""

    connection_id: str
    passenger_code: str
    passenger_name: str
    booking_reference: str
    original_journey: str
    inbound_flight: FlightRecord
    outbound_flight: FlightRecord
    available_connection_minutes: int
    minimum_connection_minutes: int
    boarding_buffer_minutes: int
    delay_impact_minutes: int
    terminal_transfer_required: bool
    is_predicted: bool
    risk_category: RiskCategory
    connection_status_label: str
    why_affected: str
    recommended_actions: list[str]
    sample_alternatives: list[AlternativeFlightSample] = Field(default_factory=list)
    reasoning: ReasoningAnalysisDTO | None = None


class PassengerImpactDTO(BaseModel):
    """Passenger-centric disruption view."""

    passenger_code: str
    display_name: str
    booking_reference: str
    original_journey: str
    connecting_flights: str
    inbound_flight_number: str
    outbound_flight_number: str
    connection_status: str
    risk_category: RiskCategory
    available_connection_minutes: int
    minimum_connection_minutes: int
    is_predicted: bool
    why_affected: str
    recommended_actions: list[str]
    sample_alternatives: list[AlternativeFlightSample] = Field(default_factory=list)


class PlaygroundRequest(BaseModel):
    """User-submitted facts, rules, and optional query for the AI Reasoning Engine."""

    premises_text: str = Field(..., min_length=1)
    query_goal: str | None = None
    context_label: str = "Playground Run"


class PlaygroundResponse(BaseModel):
    """Validated reasoning output or syntax errors for the playground."""

    valid: bool
    errors: list[str] = Field(default_factory=list)
    reasoning: ReasoningAnalysisDTO | None = None


class DataModeStatus(BaseModel):
    """Current system & data source mode."""

    mode: TypingLiteral["demo", "live"]
    api_configured: bool
    provider_name: str
    message: str


class OverviewMetricsDTO(BaseModel):
    """Live overview dashboard statistics computed from database & services."""

    data_mode: DataModeStatus
    total_monitored_flights: int
    delayed_flights: int
    cancelled_flights: int
    on_time_flights: int
    at_risk_connections: int
    critical_connections: int
    confirmed_missed_connections: int
    safe_connections: int
    affected_passengers: int
    disruption_trends: list[dict]
    risk_distribution: list[dict]
    recent_disruptions: list[FlightRecord]
    recent_insights: list[dict]


class InferenceLogDTO(BaseModel):
    """Persisted inference run summary for Reports."""

    id: int
    created_at: str
    context_label: str
    facts_count: int
    rules_count: int
    derived_count: int
    contradictions_count: int
    summary: str


class ReportsDTO(BaseModel):
    """Aggregated operational and inference statistics."""

    data_mode: DataModeStatus
    total_flights: int
    total_disruptions: int
    average_delay_minutes: float
    max_delay_minutes: int
    risk_breakdown: dict[str, int]
    total_passengers: int
    affected_passengers: int
    total_inference_runs: int
    inference_logs: list[InferenceLogDTO]


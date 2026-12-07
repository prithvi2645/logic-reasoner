"""Connection risk analysis, passenger impact, explainable reasoning, and reporting."""

from __future__ import annotations

import csv
import io
from datetime import datetime, timezone

from .database import get_connection
from .engine import run_inference
from .flight_service import get_data_mode_status, list_flights
from .models import (
    AlternativeFlightSample,
    ConnectionAnalysisDTO,
    ContradictionDTO,
    FlightRecord,
    InferenceLogDTO,
    OverviewMetricsDTO,
    PassengerImpactDTO,
    PlaygroundResponse,
    QueryVerdictDTO,
    ReasoningAnalysisDTO,
    ReportsDTO,
    RiskCategory,
    TraceStepDTO,
)
from .parser import build_flight_connection_logic, build_knowledge_base, parse_literal
from .query import check_goal

_SAMPLE_ALTERNATIVES: dict[tuple[str, str], list[AlternativeFlightSample]] = {
    ("DEL", "LHR"): [
        AlternativeFlightSample(
            flight_number="BA-144 (Sample)",
            airline="British Airways",
            route="DEL → LHR",
            scheduled_departure="2026-12-07T14:10:00",
            scheduled_arrival="2026-12-07T18:55:00",
            note="Sample recommendation — not confirmed bookable inventory",
        ),
        AlternativeFlightSample(
            flight_number="VS-301 (Sample)",
            airline="Virgin Atlantic",
            route="DEL → LHR",
            scheduled_departure="2026-12-07T16:25:00",
            scheduled_arrival="2026-12-07T21:10:00",
            note="Sample recommendation — not confirmed bookable inventory",
        ),
    ],
    ("FRA", "JFK"): [
        AlternativeFlightSample(
            flight_number="LH-404 (Sample)",
            airline="Lufthansa",
            route="FRA → JFK",
            scheduled_departure="2026-12-07T17:10:00",
            scheduled_arrival="2026-12-07T20:00:00",
            note="Sample recommendation — not confirmed bookable inventory",
        ),
    ],
    ("BLR", "DEL"): [
        AlternativeFlightSample(
            flight_number="UK-808 (Sample)",
            airline="Vistara",
            route="BLR → DEL",
            scheduled_departure="2026-12-07T08:15:00",
            scheduled_arrival="2026-12-07T11:00:00",
            note="Sample recommendation — not confirmed bookable inventory",
        ),
    ],
}


def _minutes_between(earlier_iso: str, later_iso: str) -> int:
    t1 = datetime.fromisoformat(earlier_iso)
    t2 = datetime.fromisoformat(later_iso)
    return int((t2 - t1).total_seconds() // 60)


def _execute_reasoning_text(
    premises_text: str,
    query_goal: str | None = None,
    log_label: str | None = None,
) -> PlaygroundResponse:
    kb, errors = build_knowledge_base(premises_text)
    if errors:
        return PlaygroundResponse(valid=False, errors=errors, reasoning=None)

    result = run_inference(kb)

    query_dto: QueryVerdictDTO | None = None
    if query_goal and query_goal.strip():
        try:
            goal_lit = parse_literal(query_goal)
        except ValueError as exc:
            return PlaygroundResponse(
                valid=False,
                errors=[f"Query goal error: {exc}"],
                reasoning=None,
            )
        qres = check_goal(kb, result, goal_lit)
        query_dto = QueryVerdictDTO(
            goal=str(qres.goal),
            verdict=qres.verdict,
            explanation=qres.explanation,
            proof_path=[
                TraceStepDTO(
                    number=s.number,
                    rule_name=s.rule_name,
                    rule_used=str(s.rule_used),
                    fact_used=str(s.fact_used),
                    derived=str(s.derived),
                    explanation=s.explanation,
                )
                for s in qres.proof_path
            ],
        )

    trace_dtos = [
        TraceStepDTO(
            number=s.number,
            rule_name=s.rule_name,
            rule_used=str(s.rule_used),
            fact_used=str(s.fact_used),
            derived=str(s.derived),
            explanation=s.explanation,
        )
        for s in result.trace
    ]
    contradiction_dtos = [
        ContradictionDTO(
            atom=c.atom,
            positive=str(c.positive),
            negative=str(c.negative),
            positive_source=c.positive_source,
            negative_source=c.negative_source,
            message=c.message,
        )
        for c in result.contradictions
    ]

    if result.contradictions:
        final_conclusion = (
            f"Contradiction detected on {', '.join(c.atom for c in result.contradictions)}. "
            "Review conflicting premises before taking operational action."
        )
    elif result.derived:
        final_conclusion = (
            f"Derived {len(result.derived)} conclusion(s) in {len(result.trace)} inference step(s): "
            + ", ".join(sorted(str(d) for d in result.derived))
        )
    else:
        final_conclusion = "No additional conclusions could be soundly derived from the given premises."

    if log_label:
        _record_inference_log(
            context_label=log_label,
            facts_count=len(kb.facts),
            rules_count=len(kb.rules),
            derived_count=len(result.derived),
            contradictions_count=len(result.contradictions),
            summary=final_conclusion,
        )

    return PlaygroundResponse(
        valid=True,
        errors=[],
        reasoning=ReasoningAnalysisDTO(
            initial_facts=sorted(str(f) for f in kb.facts),
            rules_applied=[str(r) for r in kb.rules],
            derived_facts=sorted(str(d) for d in result.derived),
            all_facts=sorted(str(f) for f in result.facts),
            trace=trace_dtos,
            contradictions=contradiction_dtos,
            query_result=query_dto,
            final_conclusion=final_conclusion,
        ),
    )


def _record_inference_log(
    context_label: str,
    facts_count: int,
    rules_count: int,
    derived_count: int,
    contradictions_count: int,
    summary: str,
) -> None:
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO inference_logs (
                created_at, context_label, facts_count, rules_count,
                derived_count, contradictions_count, summary
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                now_iso,
                context_label,
                facts_count,
                rules_count,
                derived_count,
                contradictions_count,
                summary,
            ),
        )


def run_playground_inference(
    premises_text: str,
    query_goal: str | None = None,
    context_label: str = "AI Playground",
) -> PlaygroundResponse:
    """Execute user-provided logical rules and facts and persist an audit log."""
    return _execute_reasoning_text(premises_text, query_goal, log_label=context_label)


def _classify_connection(
    inbound: FlightRecord,
    outbound: FlightRecord,
    minimum_connection_minutes: int,
    terminal_transfer_required: bool,
) -> tuple[RiskCategory, bool, int, int, str, list[str]]:
    """Compute available connection time, risk class, and assistance guidance."""
    available_minutes = _minutes_between(inbound.estimated_arrival, outbound.scheduled_departure)
    boarding_buffer = _minutes_between(inbound.estimated_arrival, outbound.boarding_close_time)
    transfer_buffer = 15 if terminal_transfer_required else 0
    effective_mct = minimum_connection_minutes + transfer_buffer

    if inbound.status == "Cancelled":
        return (
            "Confirmed Missed",
            False,
            available_minutes,
            boarding_buffer,
            f"Inbound flight {inbound.flight_number} is confirmed Cancelled; passenger cannot make {outbound.flight_number}.",
            [
                f"Contact {inbound.airline} immediately to rebook on an alternative feeder or direct routing.",
                "Check sample alternative flights below (not confirmed bookable inventory).",
                f"Notify {outbound.airline} regarding onward segment {outbound.flight_number}.",
            ],
        )

    if inbound.is_arrival_confirmed and (
        available_minutes < minimum_connection_minutes or boarding_buffer < 0
    ):
        return (
            "Confirmed Missed",
            False,
            available_minutes,
            boarding_buffer,
            (
                f"Inbound flight {inbound.flight_number} has confirmed arrival at "
                f"{inbound.estimated_arrival[11:16]}, leaving {available_minutes} min before "
                f"{outbound.flight_number} departure ({boarding_buffer} min vs. gate closure)."
            ),
            [
                "Proceed to airline transfer/rebooking desk immediately.",
                "Request rebooking assistance onto the next available departure.",
                "Check sample alternative flights below (label-verified demo guidance).",
            ],
        )

    if available_minutes < 30 or boarding_buffer < 0:
        return (
            "Critical",
            True,
            available_minutes,
            boarding_buffer,
            (
                f"Predicted {inbound.delay_minutes}-minute delay on {inbound.flight_number} reduces "
                f"estimated connection time to {available_minutes} min (required {effective_mct} min"
                f"{' incl. terminal transfer' if terminal_transfer_required else ''}). "
                "Outcome is predicted from estimated arrival, not yet a confirmed miss."
            ),
            [
                f"Monitor {inbound.flight_number} and {outbound.flight_number} live gate updates closely.",
                "Contact the airline transfer desk in advance to request priority transit or standby rebooking.",
                "Check sample alternative flights below in case the predicted delay holds.",
            ],
        )

    if available_minutes < effective_mct:
        return (
            "At Risk",
            True,
            available_minutes,
            boarding_buffer,
            (
                f"Estimated connection window of {available_minutes} min is tighter than the "
                f"minimum connection requirement ({effective_mct} min)."
            ),
            [
                "Monitor connecting gate and terminal transfer status.",
                "Verify latest inbound arrival estimate upon landing.",
                "Prepare backup alternative flight options with the airline.",
            ],
        )

    return (
        "Safe",
        not inbound.is_arrival_confirmed,
        available_minutes,
        boarding_buffer,
        (
            f"Available connection time ({available_minutes} min) comfortably exceeds the "
            f"minimum requirement ({effective_mct} min)."
        ),
        [
            "No disruption action required; continue standard boarding monitoring.",
        ],
    )


def analyze_connections(
    include_reasoning: bool = False,
    target_connection_id: str | None = None,
    log_reasoning: bool = False,
) -> list[ConnectionAnalysisDTO]:
    """Analyze every passenger's connecting itinerary against current flight states."""
    flights_by_num = {f.flight_number: f for f in list_flights()}

    with get_connection() as conn:
        pax_rows = conn.execute("SELECT * FROM passengers ORDER BY id ASC").fetchall()

    analyses: list[ConnectionAnalysisDTO] = []
    for row in pax_rows:
        inbound = flights_by_num.get(row["inbound_flight_number"])
        outbound = flights_by_num.get(row["outbound_flight_number"])
        if not inbound or not outbound:
            continue

        connection_id = f"{row['passenger_code']}-{inbound.flight_number}-{outbound.flight_number}"
        mct = int(row["minimum_connection_minutes"])
        terminal_transfer = bool(row["terminal_transfer_required"]) or (
            inbound.arrival_terminal != outbound.departure_terminal
        )

        (
            risk_category,
            is_predicted,
            available_min,
            boarding_buffer,
            why_affected,
            actions,
        ) = _classify_connection(inbound, outbound, mct, terminal_transfer)

        status_label = (
            f"{risk_category} ({'Predicted' if is_predicted else 'Confirmed'})"
            if risk_category != "Safe"
            else "Safe"
        )

        alt_key = (outbound.departure_airport, outbound.arrival_airport)
        alt_feeder_key = (inbound.departure_airport, inbound.arrival_airport)
        sample_alts = (
            _SAMPLE_ALTERNATIVES.get(alt_key, [])
            if risk_category != "Safe"
            else []
        )
        if inbound.status == "Cancelled":
            sample_alts = _SAMPLE_ALTERNATIVES.get(alt_feeder_key, []) + sample_alts

        reasoning_dto: ReasoningAnalysisDTO | None = None
        should_reason = include_reasoning or (
            target_connection_id is not None and target_connection_id == connection_id
        )
        if should_reason:
            facts, rules, goal = build_flight_connection_logic(
                inbound_flight_number=inbound.flight_number,
                inbound_status=inbound.status,
                inbound_delay_minutes=inbound.delay_minutes,
                outbound_flight_number=outbound.flight_number,
                outbound_status=outbound.status,
                risk_level=risk_category,
                is_confirmed_missed=(risk_category == "Confirmed Missed"),
                terminal_transfer_required=terminal_transfer,
                boarding_closed_before_arrival=(boarding_buffer < 0),
            )
            combined_text = "\n".join(rules + facts)
            label = (
                f"Connection Analysis: {inbound.flight_number} -> {outbound.flight_number} ({row['passenger_code']})"
                if log_reasoning
                else None
            )
            pg = _execute_reasoning_text(combined_text, query_goal=goal, log_label=label)
            reasoning_dto = pg.reasoning

        analyses.append(
            ConnectionAnalysisDTO(
                connection_id=connection_id,
                passenger_code=row["passenger_code"],
                passenger_name=row["display_name"],
                booking_reference=row["booking_reference"],
                original_journey=f"{row['origin_airport']} → {inbound.arrival_airport} → {row['destination_airport']}",
                inbound_flight=inbound,
                outbound_flight=outbound,
                available_connection_minutes=available_min,
                minimum_connection_minutes=mct,
                boarding_buffer_minutes=boarding_buffer,
                delay_impact_minutes=inbound.delay_minutes,
                terminal_transfer_required=terminal_transfer,
                is_predicted=is_predicted,
                risk_category=risk_category,
                connection_status_label=status_label,
                why_affected=why_affected,
                recommended_actions=actions,
                sample_alternatives=sample_alts,
                reasoning=reasoning_dto,
            )
        )
    return analyses


def run_connection_reasoning(connection_id: str) -> ConnectionAnalysisDTO | None:
    """Run and log the AI reasoning engine for a single connection."""
    results = analyze_connections(
        include_reasoning=False,
        target_connection_id=connection_id,
        log_reasoning=True,
    )
    for item in results:
        if item.connection_id == connection_id:
            return item
    return None


def list_passenger_impacts(
    search: str | None = None,
    risk: str | None = None,
) -> list[PassengerImpactDTO]:
    """Return passenger impact records filtered by search term and risk category."""
    connections = analyze_connections(include_reasoning=False)
    impacts: list[PassengerImpactDTO] = []

    for conn in connections:
        impacts.append(
            PassengerImpactDTO(
                passenger_code=conn.passenger_code,
                display_name=conn.passenger_name,
                booking_reference=conn.booking_reference,
                original_journey=conn.original_journey,
                connecting_flights=f"{conn.inbound_flight.flight_number} → {conn.outbound_flight.flight_number}",
                inbound_flight_number=conn.inbound_flight.flight_number,
                outbound_flight_number=conn.outbound_flight.flight_number,
                connection_status=conn.connection_status_label,
                risk_category=conn.risk_category,
                available_connection_minutes=conn.available_connection_minutes,
                minimum_connection_minutes=conn.minimum_connection_minutes,
                is_predicted=conn.is_predicted,
                why_affected=conn.why_affected,
                recommended_actions=conn.recommended_actions,
                sample_alternatives=conn.sample_alternatives,
            )
        )

    if search:
        q = search.strip().lower()
        impacts = [
            p
            for p in impacts
            if q in p.passenger_code.lower()
            or q in p.display_name.lower()
            or q in p.booking_reference.lower()
            or q in p.original_journey.lower()
            or q in p.connecting_flights.lower()
        ]
    if risk and risk != "All":
        impacts = [p for p in impacts if p.risk_category.lower() == risk.lower()]
    return impacts


def get_overview_metrics() -> OverviewMetricsDTO:
    """Compute live dashboard metrics from database flights, connections, and reasoning."""
    data_mode = get_data_mode_status()
    flights = list_flights()
    connections = analyze_connections(include_reasoning=True)

    delayed = [f for f in flights if f.status == "Delayed" or f.delay_minutes > 15]
    cancelled = [f for f in flights if f.status == "Cancelled"]
    on_time = [f for f in flights if f.status == "On Time" and f.delay_minutes <= 15]

    at_risk = sum(1 for c in connections if c.risk_category == "At Risk")
    critical = sum(1 for c in connections if c.risk_category == "Critical")
    confirmed_missed = sum(1 for c in connections if c.risk_category == "Confirmed Missed")
    safe = sum(1 for c in connections if c.risk_category == "Safe")
    affected = sum(1 for c in connections if c.risk_category != "Safe")

    disruption_trends = [
        {
            "flight": f.flight_number,
            "route": f"{f.departure_airport}→{f.arrival_airport}",
            "delayMinutes": f.delay_minutes,
            "status": f.status,
        }
        for f in flights
    ]

    risk_distribution = [
        {"name": "Safe", "value": safe, "color": "#10b981"},
        {"name": "At Risk", "value": at_risk, "color": "#f59e0b"},
        {"name": "Critical", "value": critical, "color": "#f97316"},
        {"name": "Confirmed Missed", "value": confirmed_missed, "color": "#ef4444"},
    ]

    recent_disruptions = [
        f for f in flights if f.status in ("Delayed", "Cancelled", "Landed") and (f.delay_minutes > 0 or f.status == "Cancelled")
    ]

    recent_insights = [
        {
            "connection_id": c.connection_id,
            "title": f"{c.inbound_flight.flight_number} → {c.outbound_flight.flight_number} ({c.passenger_code})",
            "risk": c.risk_category,
            "is_predicted": c.is_predicted,
            "conclusion": c.reasoning.final_conclusion if c.reasoning else c.why_affected,
            "steps_count": len(c.reasoning.trace) if c.reasoning else 0,
        }
        for c in connections
        if c.risk_category != "Safe"
    ]

    return OverviewMetricsDTO(
        data_mode=data_mode,
        total_monitored_flights=len(flights),
        delayed_flights=len(delayed),
        cancelled_flights=len(cancelled),
        on_time_flights=len(on_time),
        at_risk_connections=at_risk,
        critical_connections=critical,
        confirmed_missed_connections=confirmed_missed,
        safe_connections=safe,
        affected_passengers=affected,
        disruption_trends=disruption_trends,
        risk_distribution=risk_distribution,
        recent_disruptions=recent_disruptions,
        recent_insights=recent_insights,
    )


def get_reports_summary() -> ReportsDTO:
    """Return aggregated disruption, connection, passenger, and inference statistics."""
    data_mode = get_data_mode_status()
    flights = list_flights()
    connections = analyze_connections(include_reasoning=False)

    disrupted = [f for f in flights if f.delay_minutes > 0 or f.status == "Cancelled"]
    delays = [f.delay_minutes for f in flights if f.delay_minutes > 0]
    avg_delay = round(sum(delays) / len(delays), 1) if delays else 0.0
    max_delay = max(delays) if delays else 0

    risk_breakdown = {
        "Safe": sum(1 for c in connections if c.risk_category == "Safe"),
        "At Risk": sum(1 for c in connections if c.risk_category == "At Risk"),
        "Critical": sum(1 for c in connections if c.risk_category == "Critical"),
        "Confirmed Missed": sum(1 for c in connections if c.risk_category == "Confirmed Missed"),
    }

    with get_connection() as conn:
        log_rows = conn.execute(
            "SELECT * FROM inference_logs ORDER BY id DESC LIMIT 50"
        ).fetchall()
        total_runs = conn.execute("SELECT COUNT(*) FROM inference_logs").fetchone()[0]

    logs = [
        InferenceLogDTO(
            id=r["id"],
            created_at=r["created_at"],
            context_label=r["context_label"],
            facts_count=r["facts_count"],
            rules_count=r["rules_count"],
            derived_count=r["derived_count"],
            contradictions_count=r["contradictions_count"],
            summary=r["summary"],
        )
        for r in log_rows
    ]

    return ReportsDTO(
        data_mode=data_mode,
        total_flights=len(flights),
        total_disruptions=len(disrupted),
        average_delay_minutes=avg_delay,
        max_delay_minutes=max_delay,
        risk_breakdown=risk_breakdown,
        total_passengers=len(connections),
        affected_passengers=sum(1 for c in connections if c.risk_category != "Safe"),
        total_inference_runs=total_runs,
        inference_logs=logs,
    )


def export_disruption_csv() -> str:
    """Build a downloadable CSV report covering connections, risk, and guidance."""
    connections = analyze_connections(include_reasoning=False)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Passenger Code",
            "Booking Reference",
            "Journey",
            "Inbound Flight",
            "Inbound Status",
            "Delay (min)",
            "Outbound Flight",
            "Available Connection (min)",
            "Minimum Connection (min)",
            "Risk Category",
            "Prediction Status",
            "Why Affected",
            "Primary Recommendation",
        ]
    )
    for c in connections:
        writer.writerow(
            [
                c.passenger_code,
                c.booking_reference,
                c.original_journey,
                c.inbound_flight.flight_number,
                c.inbound_flight.status,
                c.delay_impact_minutes,
                c.outbound_flight.flight_number,
                c.available_connection_minutes,
                c.minimum_connection_minutes,
                c.risk_category,
                "Predicted" if c.is_predicted else "Confirmed",
                c.why_affected,
                c.recommended_actions[0] if c.recommended_actions else "",
            ]
        )
    return buffer.getvalue()


"""FastAPI application entry point for FlightWise."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .connection_service import (
    analyze_connections,
    export_disruption_csv,
    get_overview_metrics,
    get_reports_summary,
    list_passenger_impacts,
    run_connection_reasoning,
    run_playground_inference,
)
from .flight_service import get_data_mode_status, get_flight_by_number, list_flights
from .models import (
    ConnectionAnalysisDTO,
    DataModeStatus,
    FlightRecord,
    OverviewMetricsDTO,
    PassengerImpactDTO,
    PlaygroundRequest,
    PlaygroundResponse,
    ReportsDTO,
)
from .seed import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Ensure SQLite database tables and realistic demo data exist on startup."""
    seed_database(force=False)
    yield


app = FastAPI(
    title="FlightWise API",
    description="AI-Based Intelligent Flight Disruption and Decision Support System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, object]:
    """Return service health and current data mode."""
    mode = get_data_mode_status()
    return {"status": "ok", "service": "FlightWise", "data_mode": mode.model_dump()}


@app.get("/api/mode", response_model=DataModeStatus)
def data_mode() -> DataModeStatus:
    """Return current Demo vs Live API mode."""
    return get_data_mode_status()


@app.get("/api/overview", response_model=OverviewMetricsDTO)
def overview() -> OverviewMetricsDTO:
    """Return dynamically calculated overview KPIs, trends, and insights."""
    return get_overview_metrics()


@app.get("/api/flights", response_model=list[FlightRecord])
def flights(
    search: str | None = Query(default=None),
    airline: str | None = Query(default=None),
    status: str | None = Query(default=None),
    airport: str | None = Query(default=None),
) -> list[FlightRecord]:
    """List monitored flights with optional search and filter parameters."""
    return list_flights(search=search, airline=airline, status=status, airport=airport)


@app.get("/api/flights/{flight_number}", response_model=FlightRecord)
def flight_detail(flight_number: str) -> FlightRecord:
    """Fetch details for a specific flight number."""
    flight = get_flight_by_number(flight_number)
    if flight is None:
        raise HTTPException(status_code=404, detail=f"Flight '{flight_number}' not found.")
    return flight


@app.get("/api/connections", response_model=list[ConnectionAnalysisDTO])
def connections(include_reasoning: bool = Query(default=False)) -> list[ConnectionAnalysisDTO]:
    """Analyze all connecting itineraries."""
    return analyze_connections(include_reasoning=include_reasoning)


@app.post("/api/connections/{connection_id}/reason", response_model=ConnectionAnalysisDTO)
def reason_for_connection(connection_id: str) -> ConnectionAnalysisDTO:
    """Execute the AI reasoning engine for a specific connecting itinerary."""
    analysis = run_connection_reasoning(connection_id)
    if analysis is None:
        raise HTTPException(status_code=404, detail=f"Connection '{connection_id}' not found.")
    return analysis


@app.get("/api/passengers", response_model=list[PassengerImpactDTO])
def passengers(
    search: str | None = Query(default=None),
    risk: str | None = Query(default=None),
) -> list[PassengerImpactDTO]:
    """List passenger impact assessments with search and risk filtering."""
    return list_passenger_impacts(search=search, risk=risk)


@app.post("/api/reasoning/evaluate", response_model=PlaygroundResponse)
def evaluate_reasoning(payload: PlaygroundRequest) -> PlaygroundResponse:
    """Evaluate custom facts, rules, and optional query in the AI playground."""
    return run_playground_inference(
        premises_text=payload.premises_text,
        query_goal=payload.query_goal,
        context_label=payload.context_label,
    )


@app.get("/api/reports", response_model=ReportsDTO)
def reports() -> ReportsDTO:
    """Return aggregated disruption, risk, passenger, and inference log stats."""
    return get_reports_summary()


@app.get("/api/reports/csv")
def download_reports_csv() -> PlainTextResponse:
    """Download a CSV report of passenger connection risk and guidance."""
    csv_text = export_disruption_csv()
    return PlainTextResponse(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="flightwise_disruption_report.csv"'},
    )


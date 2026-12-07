"""Flight information service with modular live API adapter and automatic demo fallback."""

from __future__ import annotations

import os
from typing import Protocol

import httpx

from .database import get_connection
from .models import DataModeStatus, FlightRecord


class FlightDataProvider(Protocol):
    """Protocol allowing flight status providers to be swapped cleanly."""

    def fetch_flights(self) -> list[FlightRecord]: ...


class DemoFlightProvider:
    """SQLite-backed demonstration flight feed."""

    def fetch_flights(self) -> list[FlightRecord]:
        with get_connection() as conn:
            rows = conn.execute(
                "SELECT * FROM flights ORDER BY scheduled_departure ASC"
            ).fetchall()
        return [_row_to_flight(row) for row in rows]


class ExternalHttpFlightProvider:
    """Modular HTTP flight status provider configured strictly via environment variables."""

    def __init__(self, api_url: str, api_key: str) -> None:
        self.api_url = api_url
        self.api_key = api_key

    def fetch_flights(self) -> list[FlightRecord]:
        headers = {"Authorization": f"Bearer {self.api_key}"}
        with httpx.Client(timeout=5.0) as client:
            response = client.get(self.api_url, headers=headers)
            response.raise_for_status()
            payload = response.json()
        raw_items = payload.get("flights", []) if isinstance(payload, dict) else payload
        return [FlightRecord(**item, data_source="live") for item in raw_items]


def _row_to_flight(row) -> FlightRecord:
    return FlightRecord(
        id=row["id"],
        flight_number=row["flight_number"],
        airline=row["airline"],
        departure_airport=row["departure_airport"],
        arrival_airport=row["arrival_airport"],
        departure_terminal=row["departure_terminal"],
        arrival_terminal=row["arrival_terminal"],
        scheduled_departure=row["scheduled_departure"],
        estimated_departure=row["estimated_departure"],
        scheduled_arrival=row["scheduled_arrival"],
        estimated_arrival=row["estimated_arrival"],
        boarding_close_time=row["boarding_close_time"],
        status=row["status"],
        delay_minutes=row["delay_minutes"],
        is_arrival_confirmed=bool(row["is_arrival_confirmed"]),
        is_operating_confirmed=bool(row["is_operating_confirmed"]),
        disruption_reason=row["disruption_reason"],
        data_source=row["data_source"],
    )


def get_data_mode_status() -> DataModeStatus:
    """Determine whether live API credentials are configured and active."""
    api_url = os.getenv("FLIGHTWISE_API_URL", "").strip()
    api_key = os.getenv("FLIGHTWISE_API_KEY", "").strip()
    provider_name = os.getenv("FLIGHTWISE_PROVIDER_NAME", "External Aviation API").strip()

    if api_url and api_key:
        try:
            ExternalHttpFlightProvider(api_url, api_key).fetch_flights()
            return DataModeStatus(
                mode="live",
                api_configured=True,
                provider_name=provider_name,
                message=f"Connected to live aviation provider ({provider_name}).",
            )
        except Exception:
            return DataModeStatus(
                mode="demo",
                api_configured=True,
                provider_name="Demo SQLite Feed (Fallback)",
                message="Live flight API unavailable; automatically using simulated demo data.",
            )

    return DataModeStatus(
        mode="demo",
        api_configured=False,
        provider_name="Demo SQLite Feed",
        message="Running in Demo Mode with simulated flight data (no live API key required).",
    )


def list_flights(
    search: str | None = None,
    airline: str | None = None,
    status: str | None = None,
    airport: str | None = None,
) -> list[FlightRecord]:
    """Fetch flights from live provider (if configured & healthy) or demo SQLite, then filter."""
    api_url = os.getenv("FLIGHTWISE_API_URL", "").strip()
    api_key = os.getenv("FLIGHTWISE_API_KEY", "").strip()

    flights: list[FlightRecord] | None = None
    if api_url and api_key:
        try:
            flights = ExternalHttpFlightProvider(api_url, api_key).fetch_flights()
        except Exception:
            flights = None

    if flights is None:
        flights = DemoFlightProvider().fetch_flights()

    filtered = flights
    if search:
        needle = search.strip().lower()
        filtered = [
            f
            for f in filtered
            if needle in f.flight_number.lower()
            or needle in f.airline.lower()
            or needle in f.departure_airport.lower()
            or needle in f.arrival_airport.lower()
        ]
    if airline and airline != "All":
        filtered = [f for f in filtered if f.airline.lower() == airline.lower()]
    if status and status != "All":
        filtered = [f for f in filtered if f.status.lower() == status.lower()]
    if airport and airport != "All":
        ap = airport.strip().upper()
        filtered = [
            f
            for f in filtered
            if f.departure_airport.upper() == ap or f.arrival_airport.upper() == ap
        ]
    return filtered


def get_flight_by_number(flight_number: str) -> FlightRecord | None:
    """Retrieve a single flight by flight number."""
    target = flight_number.strip().upper()
    for flight in list_flights():
        if flight.flight_number.upper() == target:
            return flight
    return None


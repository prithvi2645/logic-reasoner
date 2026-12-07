"""Realistic demonstration seed data for FlightWise."""

from __future__ import annotations

from datetime import datetime, timezone

from .database import get_connection, init_db

SEED_FLIGHTS = [
    # Primary example scenario: Bengaluru -> Delhi -> London
    {
        "flight_number": "6E-203",
        "airline": "IndiGo",
        "departure_airport": "BLR",
        "arrival_airport": "DEL",
        "departure_terminal": "T1",
        "arrival_terminal": "T2",
        "scheduled_departure": "2026-12-07T06:30:00",
        "estimated_departure": "2026-12-07T07:55:00",
        "scheduled_arrival": "2026-12-07T09:15:00",
        "estimated_arrival": "2026-12-07T10:40:00",
        "boarding_close_time": "2026-12-07T07:35:00",
        "status": "Delayed",
        "delay_minutes": 85,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "Late inbound aircraft & Bengaluru ATC slot congestion",
        "data_source": "demo",
    },
    {
        "flight_number": "AI-161",
        "airline": "Air India",
        "departure_airport": "DEL",
        "arrival_airport": "LHR",
        "departure_terminal": "T3",
        "arrival_terminal": "T2",
        "scheduled_departure": "2026-12-07T10:30:00",
        "estimated_departure": "2026-12-07T10:30:00",
        "scheduled_arrival": "2026-12-07T15:15:00",
        "estimated_arrival": "2026-12-07T15:15:00",
        "boarding_close_time": "2026-12-07T10:10:00",
        "status": "On Time",
        "delay_minutes": 0,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "",
        "data_source": "demo",
    },
    # At-Risk tight connection: Mumbai -> Frankfurt -> New York
    {
        "flight_number": "LH-757",
        "airline": "Lufthansa",
        "departure_airport": "BOM",
        "arrival_airport": "FRA",
        "departure_terminal": "T2",
        "arrival_terminal": "T1",
        "scheduled_departure": "2026-12-07T02:50:00",
        "estimated_departure": "2026-12-07T03:35:00",
        "scheduled_arrival": "2026-12-07T07:45:00",
        "estimated_arrival": "2026-12-07T08:25:00",
        "boarding_close_time": "2026-12-07T03:15:00",
        "status": "Delayed",
        "delay_minutes": 40,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "Strong headwinds & departure de-icing queue",
        "data_source": "demo",
    },
    {
        "flight_number": "LH-400",
        "airline": "Lufthansa",
        "departure_airport": "FRA",
        "arrival_airport": "JFK",
        "departure_terminal": "T1",
        "arrival_terminal": "T1",
        "scheduled_departure": "2026-12-07T09:15:00",
        "estimated_departure": "2026-12-07T09:15:00",
        "scheduled_arrival": "2026-12-07T12:05:00",
        "estimated_arrival": "2026-12-07T12:05:00",
        "boarding_close_time": "2026-12-07T08:55:00",
        "status": "On Time",
        "delay_minutes": 0,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "",
        "data_source": "demo",
    },
    # Confirmed Missed scenario: inbound already landed after outbound gate closed
    {
        "flight_number": "UK-814",
        "airline": "Vistara",
        "departure_airport": "HYD",
        "arrival_airport": "DEL",
        "departure_terminal": "T1",
        "arrival_terminal": "T3",
        "scheduled_departure": "2026-12-07T05:15:00",
        "estimated_departure": "2026-12-07T07:05:00",
        "scheduled_arrival": "2026-12-07T07:25:00",
        "estimated_arrival": "2026-12-07T09:20:00",
        "boarding_close_time": "2026-12-07T06:45:00",
        "status": "Landed",
        "delay_minutes": 115,
        "is_arrival_confirmed": 1,
        "is_operating_confirmed": 1,
        "disruption_reason": "Technical inspection prior to pushback (confirmed arrival)",
        "data_source": "demo",
    },
    {
        "flight_number": "BA-142",
        "airline": "British Airways",
        "departure_airport": "DEL",
        "arrival_airport": "LHR",
        "departure_terminal": "T3",
        "arrival_terminal": "T5",
        "scheduled_departure": "2026-12-07T09:25:00",
        "estimated_departure": "2026-12-07T09:25:00",
        "scheduled_arrival": "2026-12-07T14:00:00",
        "estimated_arrival": "2026-12-07T14:00:00",
        "boarding_close_time": "2026-12-07T09:05:00",
        "status": "On Time",
        "delay_minutes": 0,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "",
        "data_source": "demo",
    },
    # Safe connection: Chennai -> Dubai -> London
    {
        "flight_number": "EK-543",
        "airline": "Emirates",
        "departure_airport": "MAA",
        "arrival_airport": "DXB",
        "departure_terminal": "T4",
        "arrival_terminal": "T3",
        "scheduled_departure": "2026-12-07T09:45:00",
        "estimated_departure": "2026-12-07T09:55:00",
        "scheduled_arrival": "2026-12-07T12:30:00",
        "estimated_arrival": "2026-12-07T12:40:00",
        "boarding_close_time": "2026-12-07T09:25:00",
        "status": "On Time",
        "delay_minutes": 10,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "",
        "data_source": "demo",
    },
    {
        "flight_number": "EK-003",
        "airline": "Emirates",
        "departure_airport": "DXB",
        "arrival_airport": "LHR",
        "departure_terminal": "T3",
        "arrival_terminal": "T3",
        "scheduled_departure": "2026-12-07T14:30:00",
        "estimated_departure": "2026-12-07T14:30:00",
        "scheduled_arrival": "2026-12-07T18:20:00",
        "estimated_arrival": "2026-12-07T18:20:00",
        "boarding_close_time": "2026-12-07T14:10:00",
        "status": "On Time",
        "delay_minutes": 0,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "",
        "data_source": "demo",
    },
    # Cancelled domestic feeder + alternative flights
    {
        "flight_number": "AI-503",
        "airline": "Air India",
        "departure_airport": "BLR",
        "arrival_airport": "DEL",
        "departure_terminal": "T2",
        "arrival_terminal": "T3",
        "scheduled_departure": "2026-12-07T07:00:00",
        "estimated_departure": "2026-12-07T07:00:00",
        "scheduled_arrival": "2026-12-07T09:45:00",
        "estimated_arrival": "2026-12-07T09:45:00",
        "boarding_close_time": "2026-12-07T06:40:00",
        "status": "Cancelled",
        "delay_minutes": 0,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 0,
        "disruption_reason": "Crew duty-time limitation (aircraft grounded)",
        "data_source": "demo",
    },
    {
        "flight_number": "6E-512",
        "airline": "IndiGo",
        "departure_airport": "PNQ",
        "arrival_airport": "BLR",
        "departure_terminal": "T1",
        "arrival_terminal": "T1",
        "scheduled_departure": "2026-12-07T11:10:00",
        "estimated_departure": "2026-12-07T11:40:00",
        "scheduled_arrival": "2026-12-07T12:40:00",
        "estimated_arrival": "2026-12-07T13:10:00",
        "boarding_close_time": "2026-12-07T10:50:00",
        "status": "Delayed",
        "delay_minutes": 30,
        "is_arrival_confirmed": 0,
        "is_operating_confirmed": 1,
        "disruption_reason": "Runway maintenance holding pattern at Pune",
        "data_source": "demo",
    },
]

SEED_PASSENGERS = [
    {
        "passenger_code": "PAX-1042",
        "display_name": "A. Mehta (Demo)",
        "booking_reference": "FW-892KLP",
        "origin_airport": "BLR",
        "destination_airport": "LHR",
        "inbound_flight_number": "6E-203",
        "outbound_flight_number": "AI-161",
        "minimum_connection_minutes": 75,
        "terminal_transfer_required": 1,
        "notes": "Bengaluru -> Delhi (T2 to T3 transfer) -> London international connection",
    },
    {
        "passenger_code": "PAX-1088",
        "display_name": "R. Kulkarni (Demo)",
        "booking_reference": "FW-310MNR",
        "origin_airport": "BLR",
        "destination_airport": "LHR",
        "inbound_flight_number": "6E-203",
        "outbound_flight_number": "AI-161",
        "minimum_connection_minutes": 75,
        "terminal_transfer_required": 1,
        "notes": "Bengaluru -> Delhi -> London connection on separate terminal transfer",
    },
    {
        "passenger_code": "PAX-2019",
        "display_name": "S. Iyer (Demo)",
        "booking_reference": "FW-554JFK",
        "origin_airport": "BOM",
        "destination_airport": "JFK",
        "inbound_flight_number": "LH-757",
        "outbound_flight_number": "LH-400",
        "minimum_connection_minutes": 60,
        "terminal_transfer_required": 0,
        "notes": "Mumbai -> Frankfurt -> New York tight Schengen/non-Schengen transit",
    },
    {
        "passenger_code": "PAX-3074",
        "display_name": "N. Rao (Demo)",
        "booking_reference": "FW-771DEL",
        "origin_airport": "HYD",
        "destination_airport": "LHR",
        "inbound_flight_number": "UK-814",
        "outbound_flight_number": "BA-142",
        "minimum_connection_minutes": 60,
        "terminal_transfer_required": 0,
        "notes": "Inbound UK-814 landed after BA-142 boarding gate closure",
    },
    {
        "passenger_code": "PAX-4021",
        "display_name": "K. Nair (Demo)",
        "booking_reference": "FW-904DXB",
        "origin_airport": "MAA",
        "destination_airport": "LHR",
        "inbound_flight_number": "EK-543",
        "outbound_flight_number": "EK-003",
        "minimum_connection_minutes": 60,
        "terminal_transfer_required": 0,
        "notes": "Chennai -> Dubai -> London with ample 110-minute buffer",
    },
    {
        "passenger_code": "PAX-5008",
        "display_name": "D. Sharma (Demo)",
        "booking_reference": "FW-618BLR",
        "origin_airport": "BLR",
        "destination_airport": "LHR",
        "inbound_flight_number": "AI-503",
        "outbound_flight_number": "AI-161",
        "minimum_connection_minutes": 75,
        "terminal_transfer_required": 0,
        "notes": "Inbound feeder AI-503 cancelled; requires immediate rebooking review",
    },
]


def seed_database(force: bool = False) -> None:
    """Populate SQLite with realistic demo flights, passengers, and initial logs."""
    init_db()
    with get_connection() as conn:
        existing_flights = conn.execute("SELECT COUNT(*) FROM flights").fetchone()[0]
        if existing_flights > 0 and not force:
            return

        if force:
            conn.execute("DELETE FROM passengers")
            conn.execute("DELETE FROM flights")
            conn.execute("DELETE FROM inference_logs")

        for flight in SEED_FLIGHTS:
            conn.execute(
                """
                INSERT INTO flights (
                    flight_number, airline, departure_airport, arrival_airport,
                    departure_terminal, arrival_terminal, scheduled_departure,
                    estimated_departure, scheduled_arrival, estimated_arrival,
                    boarding_close_time, status, delay_minutes,
                    is_arrival_confirmed, is_operating_confirmed,
                    disruption_reason, data_source
                ) VALUES (
                    :flight_number, :airline, :departure_airport, :arrival_airport,
                    :departure_terminal, :arrival_terminal, :scheduled_departure,
                    :estimated_departure, :scheduled_arrival, :estimated_arrival,
                    :boarding_close_time, :status, :delay_minutes,
                    :is_arrival_confirmed, :is_operating_confirmed,
                    :disruption_reason, :data_source
                )
                """,
                flight,
            )

        for pax in SEED_PASSENGERS:
            conn.execute(
                """
                INSERT INTO passengers (
                    passenger_code, display_name, booking_reference,
                    origin_airport, destination_airport,
                    inbound_flight_number, outbound_flight_number,
                    minimum_connection_minutes, terminal_transfer_required, notes
                ) VALUES (
                    :passenger_code, :display_name, :booking_reference,
                    :origin_airport, :destination_airport,
                    :inbound_flight_number, :outbound_flight_number,
                    :minimum_connection_minutes, :terminal_transfer_required, :notes
                )
                """,
                pax,
            )

        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        conn.execute(
            """
            INSERT INTO inference_logs (
                created_at, context_label, facts_count, rules_count,
                derived_count, contradictions_count, summary
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                now_iso,
                "Initial Demo Seed: 6E-203 -> AI-161",
                3,
                7,
                6,
                0,
                "Predicted Critical connection risk for BLR -> DEL -> LHR via Modus Ponens & Modus Tollens.",
            ),
        )


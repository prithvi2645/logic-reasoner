"""SQLite database configuration and connection helpers for FlightWise."""

from __future__ import annotations

import os
import sqlite3
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "flightwise.db"


def get_db_path() -> Path:
    """Resolve the active SQLite database path from env or default location."""
    env_path = os.getenv("FLIGHTWISE_DB_PATH")
    if env_path:
        return Path(env_path)
    if os.getenv("VERCEL"):
        # Vercel's filesystem is read-only apart from the temp folder. Data there is
        # temporary; the demo data is re-seeded whenever a new instance starts.
        return Path(tempfile.gettempdir()) / "flightwise.db"
    return DEFAULT_DB_PATH


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Yield a SQLite connection with row dictionary access enabled."""
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create database tables if they do not already exist."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS flights (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                flight_number TEXT NOT NULL UNIQUE,
                airline TEXT NOT NULL,
                departure_airport TEXT NOT NULL,
                arrival_airport TEXT NOT NULL,
                departure_terminal TEXT NOT NULL,
                arrival_terminal TEXT NOT NULL,
                scheduled_departure TEXT NOT NULL,
                estimated_departure TEXT NOT NULL,
                scheduled_arrival TEXT NOT NULL,
                estimated_arrival TEXT NOT NULL,
                boarding_close_time TEXT NOT NULL,
                status TEXT NOT NULL,
                delay_minutes INTEGER NOT NULL DEFAULT 0,
                is_arrival_confirmed INTEGER NOT NULL DEFAULT 0,
                is_operating_confirmed INTEGER NOT NULL DEFAULT 1,
                disruption_reason TEXT NOT NULL DEFAULT '',
                data_source TEXT NOT NULL DEFAULT 'demo'
            );

            CREATE TABLE IF NOT EXISTS passengers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                passenger_code TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL,
                booking_reference TEXT NOT NULL,
                origin_airport TEXT NOT NULL,
                destination_airport TEXT NOT NULL,
                inbound_flight_number TEXT NOT NULL,
                outbound_flight_number TEXT NOT NULL,
                minimum_connection_minutes INTEGER NOT NULL DEFAULT 60,
                terminal_transfer_required INTEGER NOT NULL DEFAULT 0,
                notes TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS inference_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                context_label TEXT NOT NULL,
                facts_count INTEGER NOT NULL,
                rules_count INTEGER NOT NULL,
                derived_count INTEGER NOT NULL,
                contradictions_count INTEGER NOT NULL,
                summary TEXT NOT NULL
            );
            """
        )


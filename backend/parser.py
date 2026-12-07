"""Parser module translating text and flight/connection states into logical facts and rules."""

from __future__ import annotations

import re

from reasoner.parser import ParseResult, build_knowledge_base, parse_literal, parse_premises


def _safe_atom(raw: str) -> str:
    """Sanitize an identifier like '6E-203' into atom-safe characters."""
    return re.sub(r"[^A-Za-z0-9_]", "_", raw.strip())


def build_flight_connection_logic(
    inbound_flight_number: str,
    inbound_status: str,
    inbound_delay_minutes: int,
    outbound_flight_number: str,
    outbound_status: str,
    risk_level: str,
    is_confirmed_missed: bool,
    terminal_transfer_required: bool,
    boarding_closed_before_arrival: bool,
) -> tuple[list[str], list[str], str]:
    """Generate clean propositional facts, rules, and target query for a connection.

    Carefully enforces logical soundness:
    - Never infers a confirmed missed connection from a predicted delay alone.
    - Uses Modus Tollens only under an explicit, authoritative status rule
      (e.g. ``Flight_Cancelled -> Operating_Status_Is_Cancelled`` with
      ``~Operating_Status_Is_Cancelled``).
    """
    in_atom = _safe_atom(inbound_flight_number)
    out_atom = _safe_atom(outbound_flight_number)

    facts: list[str] = []
    rules: list[str] = [
        f"Flight_{in_atom}_Delayed -> Connection_Status_Must_Be_Checked",
        "Connection_Status_Must_Be_Checked -> Calculate_Connection_Risk",
        "Calculate_Connection_Risk -> Generate_Passenger_Alert",
        f"Flight_{in_atom}_Cancelled -> Operating_Status_{in_atom}_Is_Cancelled",
        f"Predicted_Connection_Tight_{out_atom} -> Connection_{out_atom}_At_Risk",
        f"Connection_{out_atom}_At_Risk -> Recommend_Airline_And_Rebooking_Check",
        f"Confirmed_Arrival_After_Gate_Close_{out_atom} -> Connection_{out_atom}_Confirmed_Missed",
    ]

    if inbound_status == "Delayed" or inbound_delay_minutes > 0:
        facts.append(f"Flight_{in_atom}_Delayed")

    if inbound_status == "Cancelled":
        facts.append(f"Flight_{in_atom}_Cancelled")
        facts.append(f"Operating_Status_{in_atom}_Is_Cancelled")
    else:
        # Authoritative non-cancelled operating status enables Modus Tollens -> ~Flight_Cancelled
        facts.append(f"~Operating_Status_{in_atom}_Is_Cancelled")

    if terminal_transfer_required:
        facts.append(f"Terminal_Transfer_Required_{out_atom}")
        rules.append(
            f"Terminal_Transfer_Required_{out_atom} -> Extra_MCT_Buffer_Required"
        )

    if risk_level in ("At Risk", "Critical"):
        facts.append(f"Predicted_Connection_Tight_{out_atom}")

    if is_confirmed_missed and boarding_closed_before_arrival:
        facts.append(f"Confirmed_Arrival_After_Gate_Close_{out_atom}")

    if risk_level == "Confirmed Missed":
        query_goal = f"Connection_{out_atom}_Confirmed_Missed"
    elif risk_level in ("At Risk", "Critical"):
        query_goal = "Recommend_Airline_And_Rebooking_Check"
    else:
        query_goal = f"Flight_{in_atom}_Cancelled"

    return facts, rules, query_goal


__all__ = [
    "ParseResult",
    "build_flight_connection_logic",
    "build_knowledge_base",
    "parse_literal",
    "parse_premises",
]


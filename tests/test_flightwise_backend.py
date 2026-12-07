"""End-to-end tests for FlightWise backend APIs, connection risk, and 6 AI scenarios."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.seed import seed_database


@pytest.fixture(autouse=True)
def _isolated_db(tmp_path, monkeypatch):
    """Use an isolated temporary SQLite database for every test."""
    db_file = tmp_path / "test_flightwise.db"
    monkeypatch.setenv("FLIGHTWISE_DB_PATH", str(db_file))
    monkeypatch.delenv("FLIGHTWISE_API_KEY", raising=False)
    monkeypatch.delenv("FLIGHTWISE_API_URL", raising=False)
    seed_database(force=True)


def test_demo_mode_works_without_api_keys():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["data_mode"]["mode"] == "demo"
        assert body["data_mode"]["api_configured"] is False


def test_overview_and_flights_filters():
    with TestClient(app) as client:
        overview = client.get("/api/overview").json()
        assert overview["total_monitored_flights"] == 10
        assert overview["delayed_flights"] >= 3
        assert overview["affected_passengers"] >= 4

        indigo = client.get("/api/flights", params={"airline": "IndiGo"}).json()
        assert len(indigo) == 2
        assert all(f["airline"] == "IndiGo" for f in indigo)

        del_flights = client.get("/api/flights", params={"airport": "DEL"}).json()
        assert len(del_flights) >= 4

        detail = client.get("/api/flights/6E-203")
        assert detail.status_code == 200
        assert detail.json()["delay_minutes"] == 85


def test_connection_risk_distinguishes_predicted_vs_confirmed():
    with TestClient(app) as client:
        conns = client.get("/api/connections").json()
        by_pax = {c["passenger_code"]: c for c in conns}

        # 6E-203 (estimated arrival 10:40) -> AI-161 (scheduled departure 10:30)
        # Predicted delay MUST be Critical (Predicted), NEVER Confirmed Missed.
        pax_blr_lhr = by_pax["PAX-1042"]
        assert pax_blr_lhr["risk_category"] == "Critical"
        assert pax_blr_lhr["is_predicted"] is True
        assert pax_blr_lhr["available_connection_minutes"] == -10
        assert pax_blr_lhr["sample_alternatives"][0]["is_sample_recommendation"] is True

        # LH-757 -> LH-400 (50 min available vs 60 min MCT) -> At Risk (Predicted)
        pax_bom_jfk = by_pax["PAX-2019"]
        assert pax_bom_jfk["risk_category"] == "At Risk"
        assert pax_bom_jfk["is_predicted"] is True

        # UK-814 (confirmed landed 09:20) -> BA-142 (gate closed 09:05) -> Confirmed Missed
        pax_hyd_lhr = by_pax["PAX-3074"]
        assert pax_hyd_lhr["risk_category"] == "Confirmed Missed"
        assert pax_hyd_lhr["is_predicted"] is False

        # EK-543 -> EK-003 (110 min available) -> Safe
        pax_maa_lhr = by_pax["PAX-4021"]
        assert pax_maa_lhr["risk_category"] == "Safe"

        # Trigger live reasoning endpoint for PAX-1042
        reason_res = client.post(f"/api/connections/{pax_blr_lhr['connection_id']}/reason")
        assert reason_res.status_code == 200
        reasoning = reason_res.json()["reasoning"]
        assert "Connection_Status_Must_Be_Checked" in reasoning["derived_facts"]
        assert "Recommend_Airline_And_Rebooking_Check" in reasoning["derived_facts"]
        # Modus Tollens proves ~Flight_6E_203_Cancelled from ~Operating_Status_6E_203_Is_Cancelled
        assert "¬Flight_6E_203_Cancelled" in reasoning["derived_facts"]
        assert "Connection_AI_161_Confirmed_Missed" not in reasoning["all_facts"]


def test_six_demonstration_scenarios_in_playground():
    with TestClient(app) as client:
        # Scenario 1: Valid Modus Ponens
        s1 = client.post(
            "/api/reasoning/evaluate",
            json={
                "premises_text": "Flight_Delayed -> Check_Connection\nFlight_Delayed",
                "query_goal": "Check_Connection",
            },
        ).json()
        assert s1["valid"] is True
        assert "Check_Connection" in s1["reasoning"]["derived_facts"]
        assert s1["reasoning"]["query_result"]["verdict"] == "Derived"

        # Scenario 2: Valid Modus Tollens under explicit authoritative rule
        s2 = client.post(
            "/api/reasoning/evaluate",
            json={
                "premises_text": "Flight_Cancelled -> Status_Is_Cancelled\n~Status_Is_Cancelled",
                "query_goal": "Flight_Cancelled",
            },
        ).json()
        assert s2["valid"] is True
        assert "¬Flight_Cancelled" in s2["reasoning"]["derived_facts"]
        assert s2["reasoning"]["query_result"]["verdict"] == "Refuted"

        # Scenario 3: Missing Premise
        s3 = client.post(
            "/api/reasoning/evaluate",
            json={
                "premises_text": "Flight_Delayed -> Check_Connection",
                "query_goal": "Check_Connection",
            },
        ).json()
        assert s3["valid"] is True
        assert s3["reasoning"]["derived_facts"] == []
        assert s3["reasoning"]["query_result"]["verdict"] == "Not derivable"

        # Scenario 4: Multi-Step Reasoning
        s4 = client.post(
            "/api/reasoning/evaluate",
            json={
                "premises_text": (
                    "Flight_Delayed -> Check_Connection\n"
                    "Check_Connection -> Calculate_Connection_Risk\n"
                    "Calculate_Connection_Risk -> Generate_Alert\n"
                    "Flight_Delayed"
                ),
                "query_goal": "Generate_Alert",
            },
        ).json()
        assert s4["valid"] is True
        assert len(s4["reasoning"]["trace"]) == 3
        assert s4["reasoning"]["query_result"]["verdict"] == "Derived"

        # Scenario 6: Contradiction Detection
        s6 = client.post(
            "/api/reasoning/evaluate",
            json={
                "premises_text": "Flight_Delayed -> Check_Connection\nFlight_Delayed\n~Check_Connection"
            },
        ).json()
        assert s6["valid"] is True
        assert len(s6["reasoning"]["contradictions"]) >= 1

        # Reject affirming the consequent & denying the antecedent
        fallacy = client.post(
            "/api/reasoning/evaluate",
            json={"premises_text": "Flight_Delayed -> Check_Connection\nCheck_Connection"},
        ).json()
        assert fallacy["reasoning"]["derived_facts"] == []


def test_passengers_and_reports_csv():
    with TestClient(app) as client:
        pax = client.get("/api/passengers", params={"search": "FW-892KLP"}).json()
        assert len(pax) == 1
        assert pax[0]["passenger_code"] == "PAX-1042"

        rep = client.get("/api/reports").json()
        assert rep["total_flights"] == 10
        assert rep["total_inference_runs"] >= 1

        csv_res = client.get("/api/reports/csv")
        assert csv_res.status_code == 200
        assert "PAX-1042" in csv_res.text
        assert "BLR → DEL → LHR" in csv_res.text


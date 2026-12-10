# FlightWise — AI-Based Intelligent Flight Disruption & Decision Support System

**Tagline:** *Don't just track flights. Understand their impact.*

FlightWise analyzes flight delays, evaluates connecting itineraries against Minimum Connection Time (MCT), boarding closure, and terminal transfers, and explains every conclusion using a pure-Python **Modus Ponens** and **Modus Tollens** forward-chaining inference engine.

## Technology Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts, Framer Motion
- **Backend:** Python, FastAPI, Pydantic, Uvicorn
- **AI Reasoning Engine:** Pure Python (`reasoner/` + `backend/` wrappers: parsing, knowledge base, Modus Ponens, Modus Tollens, fixed-point forward chaining, query verdicts & minimal proof path)
- **Database:** SQLite (`backend/flightwise.db`, seeded automatically on startup)

## Folder Structure

```text
Ai mini Project/
├── backend/
│   ├── main.py                # FastAPI entry point & REST APIs
│   ├── database.py            # SQLite connection & schema
│   ├── models.py              # Pydantic domain/API models
│   ├── flight_service.py      # Flight queries & Demo/Live API fallback
│   ├── connection_service.py  # Connection risk, passenger impact, CSV export
│   ├── parser.py              # Text & flight-to-logic parser
│   ├── knowledge_base.py      # KnowledgeBase wrapper
│   ├── rules.py               # Modus Ponens & Modus Tollens
│   ├── engine.py              # Forward-chaining fixed-point loop
│   ├── query.py               # Goal evaluation (5 verdicts)
│   └── seed.py                # Realistic demo flights & passengers
├── frontend/
│   ├── src/
│   │   ├── pages/             # Overview, LiveFlights, ConnectionIntelligence,
│   │   │                      # PassengerImpact, ReasoningEngine, Reports
│   │   ├── components/        # RiskBadge, ReasoningTimeline
│   │   ├── api.ts             # Typed FastAPI client
│   │   └── types.ts           # TypeScript interfaces
│   ├── package.json
│   └── vite.config.ts         # Dev proxy (/api -> http://127.0.0.1:8000)
├── reasoner/                  # Pure-Python core reasoning library
├── tests/                     # Unit, scenario, and FastAPI backend tests
└── requirements.txt
```

## Setup & Run Instructions

### 1. Backend (FastAPI)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt

# Start FastAPI backend on port 8000
uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Run Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

## Deploy on Vercel

The frontend and backend deploy together as one project (see `vercel.json`): the website is served at `/`
and the API at `/api/`. In Vercel, import this repository, choose the **Services** preset if asked, and deploy.

The SQLite database lives in temporary storage on Vercel, so demo data is re-seeded on each new instance and
reasoning logs are not kept permanently.

## API Configuration (Demo Mode vs Live Mode)

FlightWise runs immediately in **Demo Mode** using seeded SQLite data with zero API keys required.

To connect an external flight status API, set environment variables before starting the backend:

```powershell
$env:FLIGHTWISE_API_URL = "https://your-provider.example.com/flights"
$env:FLIGHTWISE_API_KEY = "your-secret-api-key"
$env:FLIGHTWISE_PROVIDER_NAME = "My Aviation Feed"
```

If credentials are missing or the external endpoint is unreachable, FlightWise automatically falls back to Demo Mode and clearly labels all simulated data and sample alternative flights.

## Demonstration Scenarios

Open the **AI Reasoning Engine** or **Connection Intelligence** pages to test:

1. **Valid Modus Ponens:** `Flight_Delayed -> Check_Connection`, `Flight_Delayed` ⇒ `Check_Connection`.
2. **Valid Modus Tollens:** `Flight_Cancelled -> Status_Is_Cancelled`, `~Status_Is_Cancelled` ⇒ `¬Flight_Cancelled`.
3. **Missing Premise:** No unsupported conclusions derived when a premise is absent.
4. **Multi-Step Reasoning:** Forward chaining from `Flight_Delayed` through `Check_Connection` → `Calculate_Connection_Risk` → `Generate_Alert`.
5. **Predicted vs Confirmed Connection Risk:** `6E-203` (`BLR → DEL`, +85m predicted delay) connecting to `AI-161` (`DEL → LHR`) is classified as **Critical (Predicted)** — never falsely marked as Confirmed Missed from a prediction alone; `UK-814 → BA-142` (confirmed landed after gate close) is marked **Confirmed Missed**.
6. **Contradiction Detection:** Conflicting facts (`Flight_Delayed` + `~Check_Connection`) are flagged safely without crashing.

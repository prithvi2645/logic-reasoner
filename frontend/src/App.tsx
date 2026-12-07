import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BrainCircuit,
  FileBarChart2,
  GitFork,
  LayoutDashboard,
  Menu,
  Plane,
  Radio,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import { ConnectionIntelligencePage } from "./pages/ConnectionIntelligencePage";
import { LiveFlightsPage } from "./pages/LiveFlightsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { PassengerImpactPage } from "./pages/PassengerImpactPage";
import { ReasoningEnginePage } from "./pages/ReasoningEnginePage";
import { ReportsPage } from "./pages/ReportsPage";
import type { OverviewMetrics } from "./types";

type PageKey =
  | "overview"
  | "flights"
  | "connections"
  | "passengers"
  | "reasoning"
  | "reports";

const NAV_ITEMS: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "flights", label: "Live Flights", icon: Plane },
  { key: "connections", label: "Connection Intelligence", icon: GitFork },
  { key: "passengers", label: "Passenger Impact", icon: Users },
  { key: "reasoning", label: "AI Reasoning Engine", icon: BrainCircuit },
  { key: "reports", label: "Reports", icon: FileBarChart2 },
];

const PAGE_TITLES: Record<PageKey, { title: string; subtitle: string }> = {
  overview: {
    title: "Operations Overview",
    subtitle: "Real-time disruption intelligence & connection risk posture",
  },
  flights: {
    title: "Live Flights Monitor",
    subtitle: "Searchable flight schedules, delays, and operational status",
  },
  connections: {
    title: "Connection Intelligence",
    subtitle: "MCT risk detection & Modus Ponens / Modus Tollens explainability",
  },
  passengers: {
    title: "Passenger Impact Analysis",
    subtitle: "Affected demo journeys, risk tiers, and next-step assistance",
  },
  reasoning: {
    title: "AI Reasoning Engine",
    subtitle: "Interactive forward-chaining playground with Modus Ponens & Modus Tollens",
  },
  reports: {
    title: "Disruption & AI Audit Reports",
    subtitle: "Operational statistics, inference logs, and CSV export",
  },
};

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>("overview");
  const [flightFilter, setFlightFilter] = useState<string | undefined>(undefined);
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setOverviewLoading(true);
    api
      .getOverview()
      .then((data) => {
        setOverview(data);
        setBackendError(null);
      })
      .catch((err: Error) => setBackendError(err.message))
      .finally(() => setOverviewLoading(false));
  }, [activePage]);

  const handleNavigate = (page: string, flightNumber?: string) => {
    setFlightFilter(flightNumber);
    setActivePage(page as PageKey);
    setMobileMenuOpen(false);
  };

  const mode = overview?.data_mode;
  const pageMeta = PAGE_TITLES[activePage];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 p-5 text-slate-200">
      <div>
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-md">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">FlightWise</div>
            <div className="text-[11px] font-medium text-cyan-400">Disruption Intelligence</div>
          </div>
        </div>

        <nav className="mt-8 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.key;
            return (
              <button
                key={item.key}
                onClick={() => handleNavigate(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-cyan-400" : "text-slate-500"}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800 pt-4 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">System Status</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
              <Activity className="h-3.5 w-3.5" />
              {backendError ? "Degraded" : "Operational"}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-slate-400">Data Feed</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                mode?.mode === "live"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              <Radio className="h-3 w-3" />
              {mode?.mode === "live" ? "Live API" : "Demo Mode"}
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {mode?.message ?? "Simulated demonstration dataset active."}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-72 shrink-0 lg:block">{SidebarContent}</aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 shrink-0">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-6 py-4 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {pageMeta.title}
                </h1>
                <p className="text-xs text-slate-500">{pageMeta.subtitle}</p>
              </div>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {mode?.mode === "live" ? "Live Aviation Feed" : "Demo Mode · Simulated Data"}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6">
          {backendError && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              Backend connection error: {backendError}. Ensure FastAPI is running on port 8000.
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {activePage === "overview" && (
                <OverviewPage
                  metrics={overview}
                  loading={overviewLoading}
                  onNavigate={handleNavigate}
                />
              )}
              {activePage === "flights" && (
                <LiveFlightsPage
                  initialFlightNumber={flightFilter}
                  onAnalyseConnections={() => handleNavigate("connections")}
                />
              )}
              {activePage === "connections" && <ConnectionIntelligencePage />}
              {activePage === "passengers" && <PassengerImpactPage />}
              {activePage === "reasoning" && <ReasoningEnginePage />}
              {activePage === "reports" && <ReportsPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}


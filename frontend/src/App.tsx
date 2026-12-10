import { useCallback, useEffect, useState } from "react";
import { FileText, LayoutList, Menu, Plane, Route, Users, Workflow, X } from "lucide-react";
import { api } from "./api";
import { ErrorNote } from "./components/ui";
import { ConnectionIntelligencePage } from "./pages/ConnectionIntelligencePage";
import { LiveFlightsPage } from "./pages/LiveFlightsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { PassengerImpactPage } from "./pages/PassengerImpactPage";
import { ReasoningEnginePage } from "./pages/ReasoningEnginePage";
import { ReportsPage } from "./pages/ReportsPage";
import type { OverviewMetrics } from "./types";

const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: LayoutList },
  { key: "flights", label: "Flights", icon: Plane },
  { key: "connections", label: "Connections", icon: Route },
  { key: "passengers", label: "Passengers", icon: Users },
  { key: "reasoning", label: "Reasoning", icon: Workflow },
  { key: "reports", label: "Reports", icon: FileText },
] as const;

type PageKey = (typeof NAV_ITEMS)[number]["key"];

const PAGE_TITLES: Record<PageKey, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "Which connecting passengers need help right now" },
  flights: { title: "Flights", subtitle: "Schedules, delays and status" },
  connections: { title: "Connections", subtitle: "Whether each transfer still works, and why" },
  passengers: { title: "Passengers", subtitle: "Who is affected and what to do for them" },
  reasoning: { title: "Reasoning", subtitle: "Test the rules engine with your own facts" },
  reports: { title: "Reports", subtitle: "Disruption totals and the audit log" },
};

const pageFromHash = (): PageKey => {
  const key = window.location.hash.slice(1);
  return NAV_ITEMS.some((n) => n.key === key) ? (key as PageKey) : "overview";
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/mark.svg" alt="" className="h-8 w-8" />
      <div className="leading-tight">
        <div className="text-base font-semibold">FlightWise</div>
        <div className="text-xs text-muted">Connection desk</div>
      </div>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>(pageFromHash);
  // what the destination should open on: a flight number or a connection id
  const [target, setTarget] = useState<string | undefined>(undefined);
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadOverview = useCallback(() => {
    setOverviewLoading(true);
    api
      .getOverview()
      .then((data) => {
        setOverview(data);
        setBackendError(null);
      })
      .catch((err: Error) => setBackendError(err.message))
      .finally(() => setOverviewLoading(false));
  }, []);

  useEffect(() => {
    loadOverview();
  }, [activePage, loadOverview]);

  // keeps the browser's back button and shared links working
  useEffect(() => {
    const sync = () => {
      setActivePage(pageFromHash());
      setMenuOpen(false);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const handleNavigate = (page: string, next?: string) => {
    setTarget(next);
    setActivePage(page as PageKey);
    setMenuOpen(false);
    window.location.hash = page;
    window.scrollTo(0, 0);
  };

  const mode = overview?.data_mode;
  const live = mode?.mode === "live";
  const meta = PAGE_TITLES[activePage];
  const affected = overview?.affected_passengers ?? 0;

  const nav = (
    <nav aria-label="Main" className="space-y-0.5">
      {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
        const active = activePage === key;
        return (
          <button
            key={key}
            onClick={() => handleNavigate(key)}
            aria-current={active ? "page" : undefined}
            className={`flex h-[34px] w-full items-center gap-2.5 rounded-md px-2.5 text-sm max-lg:h-11 ${
              active ? "bg-active font-medium" : "text-muted hover:bg-active/60 hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            {label}
            {key === "passengers" && affected > 0 && (
              <span
                className="ml-auto rounded bg-sun px-1.5 text-xs font-semibold text-ink"
                title={`${affected} passengers affected`}
              >
                {affected}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const feed = (
    <div className="px-2.5 text-xs text-muted">
      <p className="flex items-center gap-2 font-medium text-ink">
        <span
          className={`h-2 w-2 rounded-full ${backendError ? "bg-bad" : live ? "bg-good" : "bg-warn-mark"}`}
        />
        {backendError ? "Server unreachable" : live ? "Live flight data" : "Demo data"}
      </p>
      <p className="mt-1">
        {live ? mode?.message : "Simulated flights and passengers. No live airline feed."}
      </p>
    </div>
  );

  return (
    <div className="flex min-h-screen max-lg:flex-col">
      <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 flex-col px-3 py-4 lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <div className="mt-7">{nav}</div>
        <div className="mt-auto">{feed}</div>
      </aside>

      <header className="flex items-center justify-between px-4 py-2 lg:hidden">
        <Brand />
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-md border border-control bg-white"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>
      {menuOpen && (
        <div className="space-y-4 px-3 pb-4 lg:hidden">
          {nav}
          {feed}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
        <main className="flex-1 border-line bg-white p-4 max-lg:border-t sm:p-6 lg:rounded-2xl lg:border">
          <div className="mx-auto w-full max-w-[1200px]">
            <div className="mb-5">
              <h1 className="text-[22px] leading-7 font-semibold">{meta.title}</h1>
              <p className="text-muted">{meta.subtitle}</p>
            </div>

            {backendError && (
              <div className="mb-5">
                <ErrorNote>
                  Couldn't reach the server: {backendError}. If you're running locally, start FastAPI
                  on port 8000.{" "}
                  <button onClick={loadOverview} className="link">
                    Retry
                  </button>
                </ErrorNote>
              </div>
            )}

            {activePage === "overview" && (
              <OverviewPage
                metrics={overview}
                loading={overviewLoading}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === "flights" && (
              <LiveFlightsPage
                initialFlightNumber={target}
                onAnalyseConnections={() => handleNavigate("connections")}
              />
            )}
            {activePage === "connections" && <ConnectionIntelligencePage initialId={target} />}
            {activePage === "passengers" && <PassengerImpactPage />}
            {activePage === "reasoning" && <ReasoningEnginePage />}
            {activePage === "reports" && <ReportsPage />}
          </div>
        </main>
      </div>
    </div>
  );
}

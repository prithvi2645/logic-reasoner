import { useEffect, useState } from "react";
import { AlertCircle, BrainCircuit, Play, RotateCcw } from "lucide-react";
import { api } from "../api";
import { ReasoningTimeline } from "../components/ReasoningTimeline";
import type { PlaygroundResponse } from "../types";

const PRESETS: { label: string; premises: string; query: string; note: string }[] = [
  {
    label: "1. Modus Ponens",
    premises: "Flight_Delayed -> Check_Connection\nFlight_Delayed",
    query: "Check_Connection",
    note: "From P → Q and P, derive Q.",
  },
  {
    label: "2. Modus Tollens",
    premises: "Flight_Cancelled -> Status_Is_Cancelled\n~Status_Is_Cancelled",
    query: "Flight_Cancelled",
    note: "Under authoritative status rule: P → Q and ¬Q derive ¬P.",
  },
  {
    label: "3. Missing Premise",
    premises: "Flight_Delayed -> Check_Connection",
    query: "Check_Connection",
    note: "No fact about Flight_Delayed: never infer unsupported conclusions.",
  },
  {
    label: "4. Multi-Step Chain",
    premises:
      "Flight_Delayed -> Check_Connection\nCheck_Connection -> Calculate_Connection_Risk\nCalculate_Connection_Risk -> Generate_Alert\nFlight_Delayed\nPassenger_Has_Connecting_Booking",
    query: "Generate_Alert",
    note: "Forward chaining derives conclusions step by step to fixed point.",
  },
  {
    label: "5. Classic A -> B -> C",
    premises: "A -> B\nB -> C\nA",
    query: "C",
    note: "Derives B then C using Modus Ponens in 2 steps.",
  },
  {
    label: "6. Contradiction",
    premises: "Flight_Delayed -> Check_Connection\nFlight_Delayed\n~Check_Connection",
    query: "Check_Connection",
    note: "Contradictory facts are detected and reported safely.",
  },
  {
    label: "Fallacy Trap (Rejected)",
    premises: "Flight_Delayed -> Check_Connection\nCheck_Connection",
    query: "Flight_Delayed",
    note: "Affirming the consequent is rejected: Q does NOT prove P.",
  },
];

export function ReasoningEnginePage() {
  const [premisesText, setPremisesText] = useState(PRESETS[3].premises);
  const [queryGoal, setQueryGoal] = useState(PRESETS[3].query);
  const [activeNote, setActiveNote] = useState(PRESETS[3].note);
  const [result, setResult] = useState<PlaygroundResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const runEngine = async (text = premisesText, query = queryGoal, label = "AI Playground") => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await api.evaluateReasoning(text, query, label);
      setResult(res);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to evaluate reasoning");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runEngine(PRESETS[3].premises, PRESETS[3].query, PRESETS[3].label);
  }, []);

  const loadPreset = (preset: (typeof PRESETS)[number]) => {
    setPremisesText(preset.premises);
    setQueryGoal(preset.query);
    setActiveNote(preset.note);
    runEngine(preset.premises, preset.query, preset.label);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <BrainCircuit className="h-4 w-4 text-cyan-600" />
          Demonstration Scenarios &amp; Logical Safeguards
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => loadPreset(preset)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-900"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-slate-500">{activeNote}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div>
            <label className="block text-sm font-semibold text-slate-900">
              Knowledge Base (Facts &amp; Implication Rules)
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              Facts: <code>P</code>, <code>~P</code> | Rules: <code>P -&gt; Q</code>,{" "}
              <code>P =&gt; Q</code>
            </p>
            <textarea
              value={premisesText}
              onChange={(e) => setPremisesText(e.target.value)}
              rows={9}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:bg-white focus:outline-none"
              placeholder="A -> B&#10;B -> C&#10;A"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-900">
              Query Goal (Optional)
            </label>
            <input
              type="text"
              value={queryGoal}
              onChange={(e) => setQueryGoal(e.target.value)}
              placeholder="e.g. C or ~Flight_Cancelled"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-cyan-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => runEngine()}
              disabled={loading || !premisesText.trim()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Play className="h-4 w-4 text-cyan-400" />
              {loading ? "Running Inference..." : "Run Inference"}
            </button>
            <button
              onClick={() => {
                setPremisesText("");
                setQueryGoal("");
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Inference Execution &amp; Proof Trace
          </h3>

          {apiError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {apiError}
            </div>
          )}

          {result && !result.valid && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                Input Validation Errors
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-xs">
                {result.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {result && result.valid && result.reasoning && (
            <ReasoningTimeline reasoning={result.reasoning} />
          )}

          {!result && !apiError && (
            <p className="text-sm text-slate-500">
              Enter facts and rules on the left, then click <b>Run Inference</b>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


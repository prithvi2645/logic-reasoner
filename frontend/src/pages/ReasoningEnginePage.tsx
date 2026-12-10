import { useEffect, useState } from "react";
import { api } from "../api";
import { ReasoningTimeline } from "../components/ReasoningTimeline";
import { Empty, ErrorNote } from "../components/ui";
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
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Example scenarios">
          {PRESETS.map((preset) => {
            const on = preset.note === activeNote;
            return (
              <button
                key={preset.label}
                onClick={() => loadPreset(preset)}
                aria-pressed={on}
                className={`btn ${on ? "border-ink! bg-active!" : ""}`}
              >
                {preset.label.replace(/^\d+\. /, "")}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-muted">{activeNote}</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="panel space-y-4 p-5">
          <div>
            <label htmlFor="premises" className="font-semibold">
              Facts and rules
            </label>
            <p id="premises-help" className="mt-0.5 text-xs text-muted">
              One per line. Facts: <code>P</code>, <code>~P</code>. Rules: <code>P -&gt; Q</code> or{" "}
              <code>P =&gt; Q</code>.
            </p>
            <textarea
              id="premises"
              aria-describedby="premises-help"
              value={premisesText}
              onChange={(e) => setPremisesText(e.target.value)}
              rows={9}
              spellCheck={false}
              className="field mt-2 h-auto! py-2 font-mono text-[13px] leading-6"
              placeholder={"A -> B\nB -> C\nA"}
            />
          </div>

          <div>
            <label htmlFor="goal" className="font-semibold">
              Question <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="goal"
              type="text"
              value={queryGoal}
              onChange={(e) => setQueryGoal(e.target.value)}
              placeholder="e.g. C or ~Flight_Cancelled"
              className="field mt-1.5 font-mono text-[13px]"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => runEngine()}
              disabled={loading || !premisesText.trim()}
              className="btn btn-primary flex-1"
            >
              {loading ? "Running…" : "Run inference"}
            </button>
            <button
              onClick={() => {
                setPremisesText("");
                setQueryGoal("");
                setActiveNote("Write your own facts and rules.");
                setResult(null);
              }}
              className="btn"
            >
              Clear
            </button>
          </div>
        </section>

        <section className="panel p-5" aria-live="polite">
          <h2 className="panel-title mb-4">Result</h2>

          {apiError && <ErrorNote>{apiError}</ErrorNote>}

          {result && !result.valid && (
            <ErrorNote>
              <p className="font-semibold">Check your input</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {result.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </ErrorNote>
          )}

          {result && result.valid && result.reasoning && (
            <ReasoningTimeline reasoning={result.reasoning} />
          )}

          {!result && !apiError && (
            <Empty>Enter facts and rules, then run inference. The proof appears here.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}

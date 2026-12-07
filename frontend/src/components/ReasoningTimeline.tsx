import { AlertTriangle, CheckCircle2, GitBranch, Sparkles } from "lucide-react";
import type { ReasoningAnalysis } from "../types";

export function ReasoningTimeline({ reasoning }: { reasoning: ReasoningAnalysis }) {
  return (
    <div className="space-y-4">
      {reasoning.contradictions.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            Contradiction Detected
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {reasoning.contradictions.map((c) => (
              <li key={c.atom}>{c.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Initial Facts ({reasoning.initial_facts.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {reasoning.initial_facts.length === 0 ? (
              <span className="text-sm text-slate-500">None</span>
            ) : (
              reasoning.initial_facts.map((fact) => (
                <span
                  key={fact}
                  className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-medium text-sky-800"
                >
                  {fact}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Newly Derived Facts ({reasoning.derived_facts.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {reasoning.derived_facts.length === 0 ? (
              <span className="text-sm text-slate-500">No new facts derived</span>
            ) : (
              reasoning.derived_facts.map((fact) => (
                <span
                  key={fact}
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-800"
                >
                  {fact}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {reasoning.query_result && (
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-cyan-700" />
              Query Goal:{" "}
              <span className="font-mono text-cyan-900">{reasoning.query_result.goal}</span>
            </div>
            <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold text-cyan-300">
              Verdict: {reasoning.query_result.verdict}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-700">{reasoning.query_result.explanation}</p>
          {reasoning.query_result.proof_path.length > 0 && (
            <div className="mt-3 border-t border-cyan-200 pt-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-cyan-900">
                Minimal Proof Path
              </div>
              <ol className="mt-1.5 space-y-1 text-xs font-mono text-slate-700">
                {reasoning.query_result.proof_path.map((step) => (
                  <li key={step.number}>{step.explanation}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <GitBranch className="h-3.5 w-3.5 text-cyan-600" />
          Step-by-Step Inference Timeline ({reasoning.trace.length})
        </div>
        {reasoning.trace.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            No valid inference rules fired. Missing premises are never assumed.
          </div>
        ) : (
          <div className="space-y-2.5">
            {reasoning.trace.map((step) => (
              <div
                key={step.number}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-cyan-300">
                  {step.number}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-800">
                      {step.rule_name}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      Rule: {step.rule_used}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-sm text-slate-900">
                    Given <span className="font-semibold text-sky-700">{step.fact_used}</span>{" "}
                    &rarr; Derived{" "}
                    <span className="font-semibold text-emerald-700">{step.derived}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <div className="text-sm">
          <span className="font-semibold text-cyan-300">Final Conclusion: </span>
          {reasoning.final_conclusion}
        </div>
      </div>
    </div>
  );
}


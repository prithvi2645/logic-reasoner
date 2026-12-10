import type { ReasoningAnalysis } from "../types";
import { ErrorNote } from "./ui";

function Facts({ title, facts, derived }: { title: string; facts: string[]; derived?: boolean }) {
  return (
    <div className="min-w-0">
      <h3 className="text-sm text-muted">
        {title} ({facts.length})
      </h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {facts.length === 0 ? (
          <span className="text-sm text-muted">None</span>
        ) : (
          facts.map((fact) => (
            <code
              key={fact}
              className={`rounded px-2 py-0.5 text-xs break-all ${derived ? "bg-[#fbeeb0]" : "bg-active"}`}
            >
              {fact}
            </code>
          ))
        )}
      </div>
    </div>
  );
}

export function ReasoningTimeline({ reasoning }: { reasoning: ReasoningAnalysis }) {
  const query = reasoning.query_result;
  return (
    <div className="space-y-5">
      {reasoning.contradictions.length > 0 && (
        <ErrorNote>
          <p className="font-semibold">Contradiction detected</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {reasoning.contradictions.map((c) => (
              <li key={c.atom}>{c.message}</li>
            ))}
          </ul>
        </ErrorNote>
      )}

      {query && (
        <div className="rounded-lg border border-ink px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              Query <code className="font-medium break-all">{query.goal}</code>
            </p>
            <span className="rounded bg-ink px-2 py-0.5 text-xs font-medium text-white">
              {query.verdict}
            </span>
          </div>
          <p className="mt-1.5 text-sm break-words text-muted">{query.explanation}</p>
          {query.proof_path.length > 0 && (
            <details className="mt-2">
              <summary className="text-sm font-medium">Shortest proof</summary>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm break-words text-muted">
                {query.proof_path.map((step) => (
                  <li key={step.number}>{step.explanation}</li>
                ))}
              </ol>
            </details>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Facts title="Known facts" facts={reasoning.initial_facts} />
        <Facts title="Derived facts" facts={reasoning.derived_facts} derived />
      </div>

      <div>
        <h3 className="text-sm text-muted">Steps ({reasoning.trace.length})</h3>
        {reasoning.trace.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-control p-4 text-sm text-muted">
            No rule fired. Missing premises are never assumed.
          </p>
        ) : (
          <ol className="mt-2">
            {reasoning.trace.map((step, i) => (
              <li key={step.number} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full border border-ink text-xs font-medium">
                    {step.number}
                  </span>
                  {i < reasoning.trace.length - 1 && <span className="w-px flex-1 bg-control" />}
                </div>
                <div className="min-w-0 pb-4">
                  <p className="text-sm">
                    <code className="break-all">{step.fact_used}</code> gives{" "}
                    <code className="rounded bg-[#fbeeb0] px-1 font-medium break-all">
                      {step.derived}
                    </code>
                  </p>
                  <p className="text-xs break-all text-muted">
                    {step.rule_name}: <code>{step.rule_used}</code>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <p className="border-t border-rule pt-3 text-sm break-words">
        <span className="font-semibold">Conclusion. </span>
        {reasoning.final_conclusion}
      </p>
    </div>
  );
}

"""Goal/query checker that classifies a literal into one of five verdicts."""

from __future__ import annotations

from dataclasses import dataclass, field

from .knowledge_base import KnowledgeBase
from .models import Literal, Result, Step
from .parser import parse_literal
from .utils import negate

VERDICT_GIVEN = "Given"
VERDICT_DERIVED = "Derived"
VERDICT_REFUTED = "Refuted"
VERDICT_NOT_DERIVABLE = "Not derivable"
VERDICT_INSUFFICIENT = "Insufficient premises"


@dataclass(frozen=True)
class QueryResult:
    """Result of checking a goal literal against a KB and inference result."""

    goal: Literal
    verdict: str
    explanation: str
    proof_path: list[Step] = field(default_factory=list)


def _build_minimal_proof(
    goal: Literal,
    initial_facts: set[Literal],
    trace: list[Step],
) -> list[Step]:
    """Walk backwards through ``trace`` to collect only steps needed for ``goal``."""
    step_by_derived = {step.derived: step for step in trace}
    needed_steps: list[Step] = []
    visited: set[Literal] = set()
    current: Literal | None = goal

    while current is not None and current not in initial_facts and current not in visited:
        visited.add(current)
        step = step_by_derived.get(current)
        if step is None:
            break
        needed_steps.append(step)
        current = step.fact_used

    needed_steps.reverse()
    return needed_steps


def check_goal(kb: KnowledgeBase, result: Result, goal: Literal | str) -> QueryResult:
    """Evaluate ``goal`` and return one of the five standard verdicts.

    Verdicts:
    - ``Given``: ``goal`` was one of the starting facts.
    - ``Derived``: ``goal`` was inferred; ``proof_path`` gives the minimal steps.
    - ``Refuted``: ``negate(goal)`` is known or was derived.
    - ``Not derivable``: the atom appears in the KB, but ``goal`` cannot be reached.
    - ``Insufficient premises``: the atom does not appear anywhere in the KB.
    """
    goal_lit = parse_literal(goal) if isinstance(goal, str) else goal
    opposite = negate(goal_lit)

    if goal_lit in kb.facts:
        note = ""
        if opposite in result.facts:
            note = f" (Warning: {opposite} also holds, indicating a contradiction.)"
        return QueryResult(
            goal=goal_lit,
            verdict=VERDICT_GIVEN,
            explanation=f"'{goal_lit}' was provided directly as a starting premise.{note}",
        )

    if goal_lit in result.derived:
        proof = _build_minimal_proof(goal_lit, kb.facts, result.trace)
        note = ""
        if opposite in result.facts:
            note = f" (Warning: {opposite} also holds, indicating a contradiction.)"
        return QueryResult(
            goal=goal_lit,
            verdict=VERDICT_DERIVED,
            explanation=f"'{goal_lit}' was derived in {len(proof)} proof step(s).{note}",
            proof_path=proof,
        )

    if opposite in result.facts:
        if opposite in kb.facts:
            source_desc = "is a starting premise"
        else:
            refutation_steps = _build_minimal_proof(opposite, kb.facts, result.trace)
            source_desc = f"was derived in {len(refutation_steps)} step(s)"
        return QueryResult(
            goal=goal_lit,
            verdict=VERDICT_REFUTED,
            explanation=f"'{goal_lit}' is refuted because its negation '{opposite}' {source_desc}.",
        )

    if kb.is_known_atom(goal_lit.name):
        return QueryResult(
            goal=goal_lit,
            verdict=VERDICT_NOT_DERIVABLE,
            explanation=(
                f"Atom '{goal_lit.name}' appears in the knowledge base, "
                f"but '{goal_lit}' cannot be derived from the given premises."
            ),
        )

    return QueryResult(
        goal=goal_lit,
        verdict=VERDICT_INSUFFICIENT,
        explanation=f"Atom '{goal_lit.name}' does not appear anywhere in the knowledge base.",
    )


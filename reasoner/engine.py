"""Forward-chaining inference engine with trace recording and contradiction detection."""

from __future__ import annotations

from .knowledge_base import KnowledgeBase
from .models import Contradiction, Literal, Result, Step
from .rules import modus_ponens, modus_tollens
from .utils import format_step, negate


def _describe_source(
    literal: Literal,
    initial_facts: set[Literal],
    step_by_derived: dict[Literal, Step],
) -> str:
    """Describe whether a literal came from an initial premise or an inference step."""
    if literal in initial_facts:
        return f"initial premise '{literal}'"
    step = step_by_derived.get(literal)
    if step is not None:
        return f"Step {step.number} ({step.rule_name} on ({step.rule_used}) and {step.fact_used})"
    return "unknown source"


def _detect_contradictions(
    facts: set[Literal],
    initial_facts: set[Literal],
    trace: list[Step],
) -> list[Contradiction]:
    """Find all atoms where both ``P`` and ``¬P`` are present in ``facts``."""
    step_by_derived = {step.derived: step for step in trace}
    atom_names = sorted({literal.name for literal in facts})
    contradictions: list[Contradiction] = []

    for atom in atom_names:
        positive = Literal(name=atom, negated=False)
        negative = Literal(name=atom, negated=True)
        if positive in facts and negative in facts:
            pos_source = _describe_source(positive, initial_facts, step_by_derived)
            neg_source = _describe_source(negative, initial_facts, step_by_derived)
            message = (
                f"Contradiction on '{atom}': both {positive} (from {pos_source}) "
                f"and {negative} (from {neg_source}) hold."
            )
            contradictions.append(
                Contradiction(
                    atom=atom,
                    positive=positive,
                    negative=negative,
                    positive_source=pos_source,
                    negative_source=neg_source,
                    message=message,
                )
            )
    return contradictions


def run_inference(kb: KnowledgeBase) -> Result:
    """Run forward-chaining inference until a fixed point is reached.

    Repeatedly scans every rule in ``kb.rules`` and applies Modus Ponens and
    Modus Tollens. Only facts not already in ``facts`` are added, which prevents
    duplicates and guarantees termination even when rules form cycles.
    """
    facts: set[Literal] = set(kb.facts)
    derived: set[Literal] = set()
    trace: list[Step] = []

    inference_rules = (
        ("Modus Ponens", modus_ponens, lambda rule: rule.antecedent),
        ("Modus Tollens", modus_tollens, lambda rule: negate(rule.consequent)),
    )

    while True:
        new_found = False
        for rule in kb.rules:
            for rule_name, rule_fn, fact_selector in inference_rules:
                candidate = rule_fn(rule, facts)
                if candidate is not None and candidate not in facts:
                    facts.add(candidate)
                    derived.add(candidate)
                    fact_used = fact_selector(rule)
                    step_number = len(trace) + 1
                    explanation = format_step(
                        number=step_number,
                        rule_name=rule_name,
                        rule_used=rule,
                        fact_used=fact_used,
                        derived=candidate,
                    )
                    trace.append(
                        Step(
                            number=step_number,
                            rule_name=rule_name,
                            rule_used=rule,
                            fact_used=fact_used,
                            derived=candidate,
                            explanation=explanation,
                        )
                    )
                    new_found = True
        if not new_found:
            break

    contradictions = _detect_contradictions(facts, kb.facts, trace)
    return Result(
        facts=facts,
        derived=derived,
        trace=trace,
        contradictions=contradictions,
    )


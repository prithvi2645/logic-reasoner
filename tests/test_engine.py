"""Unit tests for the KnowledgeBase, forward-chaining engine, and query checker."""

from reasoner.engine import run_inference
from reasoner.knowledge_base import KnowledgeBase
from reasoner.models import Literal, Rule
from reasoner.parser import build_knowledge_base
from reasoner.query import (
    VERDICT_DERIVED,
    VERDICT_GIVEN,
    VERDICT_INSUFFICIENT,
    VERDICT_NOT_DERIVABLE,
    VERDICT_REFUTED,
    check_goal,
)


def test_knowledge_base_duplicate_prevention():
    kb = KnowledgeBase()
    assert kb.add_fact(Literal("A")) is True
    assert kb.add_fact(Literal("A")) is False
    assert len(kb.facts) == 1

    rule = Rule(Literal("A"), Literal("B"))
    assert kb.add_rule(rule) is True
    assert kb.add_rule(rule) is False
    assert len(kb.rules) == 1
    assert kb.has_fact(Literal("A")) is True
    assert kb.is_known_atom("B") is True
    assert kb.is_known_atom("Z") is False


def test_engine_trace_format_and_derived_tracking():
    kb, errors = build_knowledge_base("A -> B\nB -> C\nA")
    assert not errors

    result = run_inference(kb)
    assert Literal("A") in result.facts
    assert Literal("A") not in result.derived
    assert result.derived == {Literal("B"), Literal("C")}
    assert len(result.trace) == 2
    assert result.trace[0].explanation == "Step 1: Modus Ponens on (A → B) and A ⇒ B"
    assert result.trace[1].explanation == "Step 2: Modus Ponens on (B → C) and B ⇒ C"


def test_engine_terminates_on_cycle():
    kb, errors = build_knowledge_base("A -> B\nB -> C\nC -> A\nA")
    assert not errors

    result = run_inference(kb)
    assert result.derived == {Literal("B"), Literal("C")}
    assert len(result.trace) == 2


def test_minimal_proof_excludes_unrelated_steps():
    kb, errors = build_knowledge_base("X -> Y\nA -> B\nB -> C\nX\nA")
    assert not errors

    result = run_inference(kb)
    query_result = check_goal(kb, result, "C")
    assert query_result.verdict == VERDICT_DERIVED
    assert [step.derived for step in query_result.proof_path] == [
        Literal("B"),
        Literal("C"),
    ]


def test_query_all_five_verdicts():
    kb, errors = build_knowledge_base("A -> B\nC -> D\nA\n~E")
    assert not errors
    result = run_inference(kb)

    assert check_goal(kb, result, "A").verdict == VERDICT_GIVEN
    assert check_goal(kb, result, "B").verdict == VERDICT_DERIVED
    assert check_goal(kb, result, "~B").verdict == VERDICT_REFUTED
    assert check_goal(kb, result, "E").verdict == VERDICT_REFUTED
    assert check_goal(kb, result, "D").verdict == VERDICT_NOT_DERIVABLE
    assert check_goal(kb, result, "Z").verdict == VERDICT_INSUFFICIENT


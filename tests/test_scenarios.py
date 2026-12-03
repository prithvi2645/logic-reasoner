"""End-to-end tests covering all 14 required scenarios from the specification."""

from pathlib import Path

from reasoner import (
    VERDICT_DERIVED,
    VERDICT_GIVEN,
    VERDICT_INSUFFICIENT,
    VERDICT_NOT_DERIVABLE,
    VERDICT_REFUTED,
    Literal,
    build_knowledge_base,
    check_goal,
    parse_premises,
    run_inference,
)
from reasoner.sympy_check import sympy_entails


def _run_text(text: str):
    kb, errors = build_knowledge_base(text)
    assert errors == []
    return kb, run_inference(kb)


def test_scenario_01_valid_modus_ponens():
    _, result = _run_text("A -> B\nA")
    assert result.derived == {Literal("B")}
    assert len(result.trace) == 1


def test_scenario_02_valid_modus_tollens():
    _, result = _run_text("A -> B\n~B")
    assert result.derived == {Literal("A", negated=True)}
    assert len(result.trace) == 1


def test_scenario_03_missing_premise():
    _, result = _run_text("A -> B")
    assert result.derived == set()
    assert result.trace == []


def test_scenario_04_irrelevant_premises():
    _, result = _run_text("A -> B\nC\nD")
    assert result.derived == set()
    assert Literal("A") not in result.facts
    assert Literal("B") not in result.facts


def test_scenario_05_multistep_chain():
    _, result = _run_text("A -> B\nB -> C\nA")
    assert [step.derived for step in result.trace] == [Literal("B"), Literal("C")]
    assert len(result.trace) == 2


def test_scenario_06_mixed_chain_modus_tollens():
    _, result = _run_text("A -> B\nB -> C\n~C")
    assert [step.derived for step in result.trace] == [
        Literal("B", negated=True),
        Literal("A", negated=True),
    ]
    assert len(result.trace) == 2


def test_scenario_07_affirming_consequent_trap():
    _, result = _run_text("A -> B\nB")
    assert Literal("A") not in result.facts
    assert result.derived == set()


def test_scenario_08_denying_antecedent_trap():
    _, result = _run_text("A -> B\n~A")
    assert Literal("B", negated=True) not in result.facts
    assert result.derived == set()


def test_scenario_09_duplicate_premises():
    _, result = _run_text("A -> B\nA -> B\nA\nA")
    assert result.derived == {Literal("B")}
    assert len(result.trace) == 1


def test_scenario_10_contradiction():
    _, result = _run_text("A -> B\nA\n~B")
    assert len(result.contradictions) >= 1
    atoms = {c.atom for c in result.contradictions}
    assert "B" in atoms
    assert "A" in atoms


def test_scenario_11_cycle():
    _, result = _run_text("A -> B\nB -> A\nA")
    assert result.derived == {Literal("B")}
    assert len(result.trace) == 1


def test_scenario_12_negated_literals():
    _, result = _run_text("~A -> B\n~A")
    assert result.derived == {Literal("B")}


def test_scenario_13_syntax_errors():
    parsed = parse_premises("-> B\nA ->\nA B")
    assert not parsed.is_valid
    assert len(parsed.errors) == 3
    assert all("Line " in err for err in parsed.errors)


def test_scenario_14_query_verdicts():
    kb, result = _run_text("A -> B\nB -> C\nD -> E\nA")

    given = check_goal(kb, result, "A")
    assert given.verdict == VERDICT_GIVEN

    derived = check_goal(kb, result, "C")
    assert derived.verdict == VERDICT_DERIVED
    assert [s.derived for s in derived.proof_path] == [Literal("B"), Literal("C")]

    refuted = check_goal(kb, result, "~C")
    assert refuted.verdict == VERDICT_REFUTED

    not_derivable = check_goal(kb, result, "E")
    assert not_derivable.verdict == VERDICT_NOT_DERIVABLE

    insufficient = check_goal(kb, result, "UnknownAtom")
    assert insufficient.verdict == VERDICT_INSUFFICIENT


def test_core_package_has_no_ui_imports():
    reasoner_dir = Path(__file__).resolve().parent.parent / "reasoner"
    for py_file in reasoner_dir.glob("*.py"):
        content = py_file.read_text(encoding="utf-8")
        assert "streamlit" not in content, f"UI import found in {py_file.name}"


def test_optional_sympy_cross_check_agrees():
    kb, result = _run_text("A -> B\nB -> C\nA")
    entailed = sympy_entails(kb, Literal("C"))
    if entailed is not None:
        assert entailed is True
        assert Literal("C") in result.facts
        assert sympy_entails(kb, Literal("Z")) is False


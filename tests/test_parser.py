"""Unit tests for premise parsing and syntax validation."""

from reasoner.models import Literal, Rule
from reasoner.parser import build_knowledge_base, parse_literal, parse_premises


def test_parse_valid_facts_and_negations():
    text = """
    # Comment line should be ignored
    P
    ~Q
    !R_1
    ¬S2
    """
    result = parse_premises(text)
    assert result.is_valid
    assert result.errors == []
    assert result.facts == [
        Literal("P", False),
        Literal("Q", True),
        Literal("R_1", True),
        Literal("S2", True),
    ]
    assert result.rules == []


def test_parse_valid_implications_and_arrow_variants():
    text = """
    P -> Q
    ~Q => R
    A1 → ~B2
    !X -> !Y
    """
    result = parse_premises(text)
    assert result.is_valid
    assert result.rules == [
        Rule(Literal("P"), Literal("Q")),
        Rule(Literal("Q", True), Literal("R")),
        Rule(Literal("A1"), Literal("B2", True)),
        Rule(Literal("X", True), Literal("Y", True)),
    ]


def test_case_sensitive_atom_names():
    result = parse_premises("p -> P\np")
    assert result.is_valid
    assert Literal("p") != Literal("P")


def test_collects_all_malformed_lines_with_line_numbers():
    text = (
        "P -> Q\n"
        "-> Q\n"
        "P ->\n"
        "P -> Q -> R\n"
        "P Q\n"
        "~~P\n"
        "P & Q\n"
        "123bad\n"
    )
    result = parse_premises(text)
    assert not result.is_valid
    assert len(result.errors) == 7
    assert "Line 2:" in result.errors[0]
    assert "Line 3:" in result.errors[1]
    assert "Line 4:" in result.errors[2]
    assert "Line 5:" in result.errors[3]
    assert "Line 6:" in result.errors[4]
    assert "Line 7:" in result.errors[5]
    assert "Line 8:" in result.errors[6]


def test_build_knowledge_base_returns_empty_kb_on_errors():
    kb, errors = build_knowledge_base("A -> B\n-> C")
    assert errors
    assert kb.facts == set()
    assert kb.rules == []


def test_parse_literal_rejects_invalid_tokens():
    for bad in ("", "~~P", "P Q", "P@Q", "9lives"):
        try:
            parse_literal(bad)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Expected ValueError for {bad!r}")


def test_parse_comma_separated_and_inline_comments():
    text = "A -> B, A  # inline comment\n~C, B -> C"
    result = parse_premises(text)
    assert result.is_valid
    assert result.facts == [Literal("A"), Literal("C", True)]
    assert result.rules == [
        Rule(Literal("A"), Literal("B")),
        Rule(Literal("B"), Literal("C")),
    ]


def test_parse_empty_comma_segment_reports_line_error():
    result = parse_premises("A -> B,")
    assert not result.is_valid
    assert len(result.errors) == 1
    assert "Line 1:" in result.errors[0]


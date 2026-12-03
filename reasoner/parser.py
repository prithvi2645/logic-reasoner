"""Parser and validator for propositional facts and implication rules.

Accepted syntax:
- Facts: ``P``, ``~P``, ``!P``, ``¬P``
- Implications: ``P -> Q``, ``P => Q``, ``P → Q`` (negation allowed on either side)
- Atom names: case-sensitive, starting with a letter, followed by letters,
  digits, or underscores (``[A-Za-z][A-Za-z0-9_]*``).
- Blank lines and comment lines starting with ``#`` are skipped.

All syntax errors are collected with line numbers rather than stopping on the
first error.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from .knowledge_base import KnowledgeBase
from .models import Literal, Rule

_ARROW_PATTERN = re.compile(r"->|=>|→")
_LITERAL_PATTERN = re.compile(r"^(?:([~!¬])\s*)?([A-Za-z][A-Za-z0-9_]*)$")
_DOUBLE_NEGATION_PATTERN = re.compile(r"^[~!¬]\s*[~!¬]")
_VALID_ATOM_CHARS = re.compile(r"^[A-Za-z0-9_~!¬\s]+$")


@dataclass(frozen=True)
class ParseResult:
    """Result of parsing multi-line premise text."""

    facts: list[Literal]
    rules: list[Rule]
    errors: list[str]

    @property
    def is_valid(self) -> bool:
        """Return True when parsing succeeded with zero validation errors."""
        return len(self.errors) == 0


def parse_literal(raw: str) -> Literal:
    """Parse a single literal token such as ``P``, ``~P``, ``!P``, or ``¬P``.

    Raises ``ValueError`` with an explanatory message if the token is empty,
    contains double negation, uses unknown symbols, or is malformed.
    """
    token = raw.strip()
    if not token:
        raise ValueError("Missing literal.")

    if _DOUBLE_NEGATION_PATTERN.match(token):
        raise ValueError(
            f"Double or repeated negation is not allowed in '{token}'. Use a single '~', '!', or '¬'."
        )

    match = _LITERAL_PATTERN.fullmatch(token)
    if match:
        neg_symbol, atom_name = match.groups()
        return Literal(name=atom_name, negated=neg_symbol is not None)

    if not _VALID_ATOM_CHARS.fullmatch(token):
        bad_chars = sorted({ch for ch in token if not re.match(r"[A-Za-z0-9_~!¬\s]", ch)})
        joined = ", ".join(repr(ch) for ch in bad_chars)
        raise ValueError(f"Unknown symbol(s) {joined} in '{token}'.")

    if " " in token or "\t" in token:
        raise ValueError(
            f"Malformed literal '{token}': expected a single atom or implication, not multiple tokens."
        )

    raise ValueError(
        f"Invalid atom name '{token}': atoms must start with a letter and contain only letters, digits, or underscores."
    )


def _parse_implication(line: str, line_number: int) -> Rule:
    """Parse an implication line containing exactly one arrow operator."""
    arrows = list(_ARROW_PATTERN.finditer(line))
    if len(arrows) > 1:
        raise ValueError(
            f"Line {line_number}: Chained or nested implications ('{line}') are not supported. "
            "Write each implication on its own line (e.g. 'P -> Q' and 'Q -> R')."
        )

    arrow = arrows[0]
    lhs = line[: arrow.start()].strip()
    rhs = line[arrow.end() :].strip()

    if not lhs:
        raise ValueError(
            f"Line {line_number}: Missing antecedent before '{arrow.group()}' in '{line}'."
        )
    if not rhs:
        raise ValueError(
            f"Line {line_number}: Missing consequent after '{arrow.group()}' in '{line}'."
        )

    try:
        antecedent = parse_literal(lhs)
    except ValueError as exc:
        raise ValueError(f"Line {line_number}: Invalid antecedent — {exc}") from exc

    try:
        consequent = parse_literal(rhs)
    except ValueError as exc:
        raise ValueError(f"Line {line_number}: Invalid consequent — {exc}") from exc

    return Rule(antecedent=antecedent, consequent=consequent)


def parse_premises(text: str) -> ParseResult:
    """Parse multi-line text into facts, rules, and line-numbered errors.

    Does not raise on syntax errors; instead collects every error across all
    lines so the caller can display all issues at once.
    """
    facts: list[Literal] = []
    rules: list[Rule] = []
    errors: list[str] = []

    for line_number, raw_line in enumerate(text.splitlines(), start=1):
        # Strip full-line or inline comments starting with '#'
        without_comment = raw_line.split("#", 1)[0].strip()
        if not without_comment:
            continue

        # Support multiple comma-separated premises on one line (e.g. "A -> B, A")
        segments = [seg.strip() for seg in without_comment.split(",")]
        for segment in segments:
            if not segment:
                errors.append(
                    f"Line {line_number}: Empty premise around ',' in '{without_comment}'."
                )
                continue

            if _ARROW_PATTERN.search(segment):
                try:
                    rules.append(_parse_implication(segment, line_number))
                except ValueError as exc:
                    errors.append(str(exc))
            else:
                try:
                    facts.append(parse_literal(segment))
                except ValueError as exc:
                    errors.append(f"Line {line_number}: {exc}")

    return ParseResult(facts=facts, rules=rules, errors=errors)


def build_knowledge_base(text: str) -> tuple[KnowledgeBase, list[str]]:
    """Parse premise text and populate a ``KnowledgeBase`` if valid.

    Returns ``(kb, errors)``. When ``errors`` is non-empty, ``kb`` is empty so
    callers never run inference on partially validated input.
    """
    parsed = parse_premises(text)
    kb = KnowledgeBase()
    if not parsed.is_valid:
        return kb, parsed.errors

    for fact in parsed.facts:
        kb.add_fact(fact)
    for rule in parsed.rules:
        kb.add_rule(rule)
    return kb, []


"""Core data models for the propositional logical reasoning engine.

This module defines immutable (frozen) dataclasses for literals, implication rules,
inference trace steps, contradictions, and the overall inference result. Keeping
these types immutable allows literals and rules to be hashed and stored in sets
for automatic duplicate prevention.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Literal:
    """A propositional atom with an optional negation sign.

    Frozen so instances are hashable and can be stored directly in a ``set``.
    """

    name: str
    negated: bool = False

    def __str__(self) -> str:
        """Return display form such as ``P`` or ``¬P``."""
        return f"¬{self.name}" if self.negated else self.name


@dataclass(frozen=True)
class Rule:
    """A single implication rule of the form ``antecedent → consequent``.

    Frozen so rules can be compared by value and deduplicated cleanly.
    """

    antecedent: Literal
    consequent: Literal

    def __str__(self) -> str:
        """Return display form such as ``P → Q``."""
        return f"{self.antecedent} → {self.consequent}"


@dataclass(frozen=True)
class Step:
    """One recorded step in the forward-chaining inference trace."""

    number: int
    rule_name: str
    rule_used: Rule
    fact_used: Literal
    derived: Literal
    explanation: str

    def __str__(self) -> str:
        """Return the human-readable explanation for this inference step."""
        return self.explanation


@dataclass(frozen=True)
class Contradiction:
    """Details of a detected contradiction where both ``P`` and ``¬P`` hold."""

    atom: str
    positive: Literal
    negative: Literal
    positive_source: str
    negative_source: str
    message: str

    def __str__(self) -> str:
        """Return the human-readable contradiction description."""
        return self.message


@dataclass(frozen=True)
class Result:
    """Complete output returned by the forward-chaining inference engine."""

    facts: set[Literal]
    derived: set[Literal]
    trace: list[Step]
    contradictions: list[Contradiction]


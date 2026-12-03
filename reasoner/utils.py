"""Utility helpers for literal manipulation and human-readable formatting."""

from __future__ import annotations

from .models import Literal, Rule


def negate(literal: Literal) -> Literal:
    """Flip the negation flag of a literal.

    Applying ``negate`` twice cancels out: ``negate(negate(P)) == P``.
    """
    return Literal(name=literal.name, negated=not literal.negated)


def format_literal(literal: Literal) -> str:
    """Format a literal in standard display notation (``P`` or ``¬P``)."""
    return str(literal)


def format_rule(rule: Rule) -> str:
    """Format an implication rule in standard display notation (``P → Q``)."""
    return str(rule)


def format_step(
    number: int,
    rule_name: str,
    rule_used: Rule,
    fact_used: Literal,
    derived: Literal,
) -> str:
    """Build a consistent trace explanation string for an inference step."""
    return (
        f"Step {number}: {rule_name} on ({rule_used}) "
        f"and {fact_used} ⇒ {derived}"
    )


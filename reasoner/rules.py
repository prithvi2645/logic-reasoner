"""Valid propositional inference rules: Modus Ponens and Modus Tollens.

Only logically sound rules are implemented here:
- Modus Ponens: from ``P → Q`` and ``P``, infer ``Q``.
- Modus Tollens: from ``P → Q`` and ``¬Q``, infer ``¬P``.

Formal fallacies—affirming the consequent (``P → Q, Q ⊢ P``) and denying
the antecedent (``P → Q, ¬P ⊢ ¬Q``)—are intentionally NOT implemented.
"""

from __future__ import annotations

from collections.abc import Set

from .models import Literal, Rule
from .utils import negate


def modus_ponens(rule: Rule, facts: Set[Literal]) -> Literal | None:
    """Apply Modus Ponens to ``rule`` against ``facts``.

    Given ``P → Q``, if the exact literal ``P`` is in ``facts``, return ``Q``.
    Otherwise return ``None``.
    """
    if rule.antecedent in facts:
        return rule.consequent
    return None


def modus_tollens(rule: Rule, facts: Set[Literal]) -> Literal | None:
    """Apply Modus Tollens to ``rule`` against ``facts``.

    Given ``P → Q``, if ``negate(Q)`` is in ``facts``, return ``negate(P)``.
    Otherwise return ``None``.
    """
    if negate(rule.consequent) in facts:
        return negate(rule.antecedent)
    return None


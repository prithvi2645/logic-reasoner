"""Optional SymPy cross-check helper (never required by the core engine)."""

from __future__ import annotations

from .knowledge_base import KnowledgeBase
from .models import Literal


def _to_sympy_literal(lit: Literal, symbols_cls, not_cls):
    """Convert an internal ``Literal`` into a SymPy propositional expression."""
    sym = symbols_cls(lit.name)
    return not_cls(sym) if lit.negated else sym


def sympy_entails(kb: KnowledgeBase, goal: Literal) -> bool | None:
    """Independently check whether ``kb`` classically entails ``goal`` using SymPy.

    Returns ``True`` if entailed, ``False`` if not entailed, or ``None`` if
    ``sympy`` is not installed in the current environment.
    """
    try:
        from sympy import And, Implies, Not, Symbol
        from sympy.logic.inference import satisfiable
    except ImportError:
        return None

    premises = [_to_sympy_literal(fact, Symbol, Not) for fact in kb.facts]
    for rule in kb.rules:
        premises.append(
            Implies(
                _to_sympy_literal(rule.antecedent, Symbol, Not),
                _to_sympy_literal(rule.consequent, Symbol, Not),
            )
        )

    target = _to_sympy_literal(goal, Symbol, Not)
    if not premises:
        return False

    # KB entails target iff (KB ∧ ¬target) is unsatisfiable.
    return satisfiable(And(*premises, Not(target))) is False


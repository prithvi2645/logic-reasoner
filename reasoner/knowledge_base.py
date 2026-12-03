"""Knowledge base storing validated facts and implication rules."""

from __future__ import annotations

from .models import Literal, Rule


class KnowledgeBase:
    """Stores starting facts (as a set) and implication rules (as an ordered list).

    Storing facts in a ``set`` prevents duplicate facts automatically and lets
    the forward-chaining engine check membership in O(1) time. Rules are kept
    in a list to preserve insertion order while rejecting exact duplicates.
    """

    def __init__(self) -> None:
        self.facts: set[Literal] = set()
        self.rules: list[Rule] = []
        self._rule_set: set[Rule] = set()

    def add_fact(self, fact: Literal) -> bool:
        """Add a fact if not already present; return True if added."""
        if fact in self.facts:
            return False
        self.facts.add(fact)
        return True

    def add_rule(self, rule: Rule) -> bool:
        """Add a rule if an identical rule is not already stored; return True if added."""
        if rule in self._rule_set:
            return False
        self._rule_set.add(rule)
        self.rules.append(rule)
        return True

    def has_fact(self, fact: Literal) -> bool:
        """Return True if the exact literal is in the starting facts."""
        return fact in self.facts

    def is_known_atom(self, name: str) -> bool:
        """Return True if ``name`` appears in any starting fact or rule."""
        if any(fact.name == name for fact in self.facts):
            return True
        return any(
            rule.antecedent.name == name or rule.consequent.name == name
            for rule in self.rules
        )


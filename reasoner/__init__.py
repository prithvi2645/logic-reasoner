"""Public API for the propositional forward-chaining logical reasoner."""

from .engine import run_inference
from .knowledge_base import KnowledgeBase
from .models import Contradiction, Literal, Result, Rule, Step
from .parser import ParseResult, build_knowledge_base, parse_literal, parse_premises
from .query import (
    VERDICT_DERIVED,
    VERDICT_GIVEN,
    VERDICT_INSUFFICIENT,
    VERDICT_NOT_DERIVABLE,
    VERDICT_REFUTED,
    QueryResult,
    check_goal,
)
from .rules import modus_ponens, modus_tollens
from .utils import format_literal, format_rule, format_step, negate

__all__ = [
    "Contradiction",
    "KnowledgeBase",
    "Literal",
    "ParseResult",
    "QueryResult",
    "Result",
    "Rule",
    "Step",
    "VERDICT_DERIVED",
    "VERDICT_GIVEN",
    "VERDICT_INSUFFICIENT",
    "VERDICT_NOT_DERIVABLE",
    "VERDICT_REFUTED",
    "build_knowledge_base",
    "check_goal",
    "format_literal",
    "format_rule",
    "format_step",
    "modus_ponens",
    "modus_tollens",
    "negate",
    "parse_literal",
    "parse_premises",
    "run_inference",
]


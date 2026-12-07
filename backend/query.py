"""Query evaluation wrapper exposing the five logical verdicts."""

from reasoner.query import (
    VERDICT_DERIVED,
    VERDICT_GIVEN,
    VERDICT_INSUFFICIENT,
    VERDICT_NOT_DERIVABLE,
    VERDICT_REFUTED,
    QueryResult,
    check_goal,
)

__all__ = [
    "VERDICT_DERIVED",
    "VERDICT_GIVEN",
    "VERDICT_INSUFFICIENT",
    "VERDICT_NOT_DERIVABLE",
    "VERDICT_REFUTED",
    "QueryResult",
    "check_goal",
]


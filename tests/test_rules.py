"""Unit tests for negate(), Modus Ponens, Modus Tollens, and fallacy rejection."""

from reasoner.models import Literal, Rule
from reasoner.rules import modus_ponens, modus_tollens
from reasoner.utils import negate


def test_negate_flips_and_double_negation_cancels():
    p = Literal("P")
    not_p = negate(p)
    assert not_p == Literal("P", negated=True)
    assert str(not_p) == "¬P"
    assert negate(not_p) == p
    assert str(negate(not_p)) == "P"


def test_modus_ponens_valid_and_missing():
    rule = Rule(Literal("P"), Literal("Q"))
    assert modus_ponens(rule, {Literal("P")}) == Literal("Q")
    assert modus_ponens(rule, set()) is None
    assert modus_ponens(rule, {Literal("R")}) is None


def test_modus_ponens_with_negated_literals():
    rule = Rule(Literal("A", True), Literal("B"))
    assert modus_ponens(rule, {Literal("A", True)}) == Literal("B")
    assert modus_ponens(rule, {Literal("A", False)}) is None


def test_modus_tollens_valid_and_missing():
    rule = Rule(Literal("P"), Literal("Q"))
    assert modus_tollens(rule, {Literal("Q", True)}) == Literal("P", True)
    assert modus_tollens(rule, set()) is None


def test_modus_tollens_with_negated_literals():
    rule = Rule(Literal("P", True), Literal("Q", True))  # ¬P → ¬Q
    # Given Q (which is negate(¬Q)), derive P (which is negate(¬P))
    assert modus_tollens(rule, {Literal("Q", False)}) == Literal("P", False)


def test_reject_affirming_the_consequent_fallacy():
    """P -> Q and Q must NOT derive P."""
    rule = Rule(Literal("P"), Literal("Q"))
    facts = {Literal("Q")}
    assert modus_ponens(rule, facts) is None
    assert modus_tollens(rule, facts) is None


def test_reject_denying_the_antecedent_fallacy():
    """P -> Q and ~P must NOT derive ~Q."""
    rule = Rule(Literal("P"), Literal("Q"))
    facts = {Literal("P", True)}
    assert modus_ponens(rule, facts) is None
    assert modus_tollens(rule, facts) is None


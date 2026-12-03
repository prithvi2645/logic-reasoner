# logic_reasoner — AI-Based Logical Reasoning Using Inference Rules

A Python forward-chaining propositional inference engine that applies **Modus Ponens** and **Modus Tollens** to derive conclusions from facts and implication rules, complete with premise validation, step-by-step trace generation, contradiction detection, minimal proof query checking, a CLI, and a Streamlit web UI.

## Problem Statement

Given a set of propositional facts and simple implication rules (`P → Q`), derive all valid conclusions without falling into formal logical fallacies, while handling:

1. **Valid Modus Ponens**: from `P → Q` and `P`, derive `Q`.
2. **Valid Modus Tollens**: from `P → Q` and `¬Q`, derive `¬P`.
3. **Missing premise**: do not infer unsupported conclusions.
4. **Irrelevant premises**: ignore unrelated facts and avoid false derivations.
5. **Multi-step chains**: apply inference rules repeatedly until a fixed point is reached.

Supporting features include rule matching, line-numbered premise validation, inference trace recording, separate tracking of given vs. derived conclusions, duplicate prevention, cycle termination, contradiction reporting, and query verification.

## How It Works

The project is organized into three cleanly separated layers (the `reasoner` package has **zero UI imports**):

1. **Input Layer (`reasoner/parser.py`)**: Validates multi-line input, normalizes negation (`~`, `!`, `¬`) and implication symbols (`->`, `=>`, `→`), skips blank lines and `#` comments, and collects **all** syntax errors with line numbers.
2. **Core Layer (`models.py`, `utils.py`, `knowledge_base.py`, `rules.py`, `engine.py`, `query.py`)**:
   - Stores starting facts in a `set[Literal]` (automatic duplicate prevention and finite termination) and rules in a deduplicated `list[Rule]`.
   - Runs a forward-chaining loop applying `modus_ponens` and `modus_tollens` until no new fact is derived (fixed point).
   - Records each new derivation as a `Step` and checks for contradictions (`P` and `¬P` both holding) after inference finishes.
   - Evaluates queries into five verdicts: `Given`, `Derived` (with a minimal proof path), `Refuted`, `Not derivable`, and `Insufficient premises`.
3. **Presentation Layer (`cli.py`, `app.py`)**: Command-line tool and Streamlit dashboard with preset scenarios, inline validation errors, inference trace, contradiction warnings, query verdict badges, Graphviz chain visualization, and optional `sympy.logic` cross-checking.

## Installation & Running

Create and activate a virtual environment, then install dependencies:

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### Run the Test Suite

```bash
pytest -v
```

### Run the CLI

From interactive input:

```bash
python cli.py --query "C"
```

Or from a file:

```bash
python cli.py premises.txt --query "C"
```

### Run the Streamlit Web UI

```bash
streamlit run app.py
```

## Input Syntax

Atom names are case-sensitive, start with a letter, and may contain letters, digits, or underscores (`[A-Za-z][A-Za-z0-9_]*`). Blank lines and lines starting with `#` are ignored.

| Meaning | Accepted Input | Normalized Display |
| :--- | :--- | :--- |
| Fact | `P` | `P` |
| Negated fact | `~P`, `!P`, `¬P` | `¬P` |
| Implication | `P -> Q`, `P => Q`, `P → Q` | `P → Q` |
| Implication with negation | `~Q -> R`, `P -> ~Q` | `¬Q → R`, `P → ¬Q` |

## Example Inputs and Outputs

### Multi-step Modus Ponens Chain

Input:
```text
A -> B
B -> C
A
```
Query: `C`

Output trace & verdict:
```text
Step 1: Modus Ponens on (A → B) and A ⇒ B
Step 2: Modus Ponens on (B → C) and B ⇒ C
Derived Conclusions: B, C
Verdict: Derived ('C' was derived in 2 proof step(s).)
```

### Modus Tollens Chain

Input:
```text
A -> B
B -> C
~C
```
Query: `~A`

Output trace & verdict:
```text
Step 1: Modus Tollens on (B → C) and ¬C ⇒ ¬B
Step 2: Modus Tollens on (A → B) and ¬B ⇒ ¬A
Derived Conclusions: ¬A, ¬B
Verdict: Derived ('¬A' was derived in 2 proof step(s).)
```

## Note on Unsupported Logical Fallacies

The engine **intentionally rejects** two classical formal fallacies:

1. **Affirming the Consequent**: Given `P → Q` and `Q`, `P` is **NOT** valid (e.g., *"If it rains, the ground is wet; the ground is wet"* does **not** prove it rained—a sprinkler could be the cause).
2. **Denying the Antecedent**: Given `P → Q` and `¬P`, `¬Q` is **NOT** valid (e.g., *"If it rains, the ground is wet; it did not rain"* does **not** prove the ground is dry).

Dedicated unit and scenario tests in `tests/test_rules.py` and `tests/test_scenarios.py` verify that neither fallacy is ever inferred.


"""Command-line interface for the propositional forward-chaining reasoner."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from reasoner import (
    VERDICT_DERIVED,
    build_knowledge_base,
    check_goal,
    parse_literal,
    run_inference,
)


def _read_interactive_premises() -> str:
    """Prompt the user for multi-line premises until 'END' or EOF."""
    print("Enter premises (one fact or implication per line).")
    print("Type 'END' on a new line (or press Ctrl+Z / Ctrl+D) when finished:\n")
    lines: list[str] = []
    while True:
        try:
            line = input()
        except EOFError:
            break
        if line.strip().upper() == "END":
            break
        lines.append(line)
    return "\n".join(lines)


def _build_parser() -> argparse.ArgumentParser:
    """Create the CLI argument parser."""
    parser = argparse.ArgumentParser(
        description="AI-Based Logical Reasoning Using Modus Ponens and Modus Tollens."
    )
    parser.add_argument(
        "input_file",
        nargs="?",
        help="Optional path to a text file containing premises.",
    )
    parser.add_argument(
        "-f",
        "--file",
        dest="flag_file",
        help="Path to a text file containing premises.",
    )
    parser.add_argument(
        "-q",
        "--query",
        help="Optional goal literal to check (e.g. 'C' or '~A').",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """Run the CLI workflow and return a process exit code."""
    arg_parser = _build_parser()
    args = arg_parser.parse_args(argv)
    file_arg = args.flag_file or args.input_file

    if file_arg:
        path = Path(file_arg)
        if not path.is_file():
            print(f"Error: file not found: {path}", file=sys.stderr)
            return 1
        raw_text = path.read_text(encoding="utf-8")
    else:
        raw_text = _read_interactive_premises()

    kb, errors = build_knowledge_base(raw_text)
    if errors:
        print("Validation errors found:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    result = run_inference(kb)

    print("\n=== Parsed Premises ===")
    facts_str = ", ".join(sorted(str(f) for f in kb.facts)) or "(none)"
    print(f"Facts : {facts_str}")
    if kb.rules:
        print("Rules :")
        for idx, rule in enumerate(kb.rules, start=1):
            print(f"  {idx}. {rule}")
    else:
        print("Rules : (none)")

    print("\n=== Inference Trace ===")
    if result.trace:
        for step in result.trace:
            print(f"  {step.explanation}")
    else:
        print("  (no new facts derived)")

    print("\n=== Derived Conclusions ===")
    if result.derived:
        print("  " + ", ".join(sorted(str(lit) for lit in result.derived)))
    else:
        print("  (none)")

    print("\n=== Contradictions ===")
    if result.contradictions:
        for contradiction in result.contradictions:
            print(f"  WARNING: {contradiction.message}")
    else:
        print("  None detected.")

    if args.query is not None:
        try:
            goal = parse_literal(args.query)
        except ValueError as exc:
            print(f"\nQuery error: {exc}", file=sys.stderr)
            return 1

        query_result = check_goal(kb, result, goal)
        print("\n=== Query Verdict ===")
        print(f"Goal    : {query_result.goal}")
        print(f"Verdict : {query_result.verdict}")
        print(f"Details : {query_result.explanation}")
        if query_result.verdict == VERDICT_DERIVED and query_result.proof_path:
            print("Minimal proof:")
            for step in query_result.proof_path:
                print(f"  {step.explanation}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())


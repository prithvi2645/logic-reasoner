"""Streamlit web interface for the propositional logical reasoning engine."""

from __future__ import annotations

import html

import streamlit as st

from reasoner import (
    VERDICT_DERIVED,
    VERDICT_GIVEN,
    VERDICT_INSUFFICIENT,
    VERDICT_NOT_DERIVABLE,
    VERDICT_REFUTED,
    build_knowledge_base,
    check_goal,
    parse_literal,
    run_inference,
)
from reasoner.knowledge_base import KnowledgeBase
from reasoner.models import Literal, Result
from reasoner.sympy_check import sympy_entails

EXAMPLES: dict[str, tuple[str, str]] = {
    "1. Valid Modus Ponens": (
        "# From P -> Q and P, derive Q\nP -> Q\nP",
        "Q",
    ),
    "2. Valid Modus Tollens": (
        "# From P -> Q and ~Q, derive ~P\nP -> Q\n~Q",
        "~P",
    ),
    "3. Missing Premise": (
        "# Rule without matching fact derives nothing\nP -> Q",
        "Q",
    ),
    "4. Irrelevant Premises": (
        "# Unrelated facts C and D do not trigger P -> Q\nP -> Q\nC\nD",
        "Q",
    ),
    "5. Multi-step Chain (3 steps)": (
        "# Forward chaining across multiple rules\nA -> B\nB -> C\nC -> D\nA",
        "D",
    ),
    "6. Mixed Chain (Modus Tollens)": (
        "# Backward propagation of negation via Modus Tollens\nA -> B\nB -> C\n~C",
        "~A",
    ),
    "7. Fallacy Trap: Affirming Consequent": (
        "# P -> Q and Q must NOT derive P\nP -> Q\nQ",
        "P",
    ),
    "8. Fallacy Trap: Denying Antecedent": (
        "# P -> Q and ~P must NOT derive ~Q\nP -> Q\n~P",
        "~Q",
    ),
    "9. Duplicate Premises": (
        "# Duplicate facts & rules are ignored cleanly\nA -> B\nA -> B\nA\nA",
        "B",
    ),
    "10. Contradiction Demo": (
        "# Conflicting premises are detected safely\nA -> B\nA\n~B",
        "B",
    ),
    "11. Cyclic Rules Demo": (
        "# Cycle A -> B and B -> A still terminates\nA -> B\nB -> A\nA",
        "B",
    ),
    "12. Negated Literals": (
        "# Negated antecedent via Modus Ponens\n~A -> B\n~A",
        "B",
    ),
    "13. Syntax Error Handling": (
        "# Malformed lines report line numbers without crashing\n-> B\nA ->\nA B",
        "",
    ),
}

_CUSTOM_CSS = """
<style>
.reasoner-card {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    padding: 0.85rem 1rem;
    margin-bottom: 0.65rem;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}
.step-badge {
    display: inline-block;
    background: #eff6ff;
    color: #1d4ed8;
    font-weight: 600;
    font-size: 0.78rem;
    padding: 0.15rem 0.55rem;
    border-radius: 999px;
    margin-right: 0.45rem;
}
.rule-badge {
    display: inline-block;
    background: #ecfdf5;
    color: #047857;
    font-weight: 600;
    font-size: 0.78rem;
    padding: 0.15rem 0.55rem;
    border-radius: 999px;
}
.fact-pill {
    display: inline-block;
    padding: 0.22rem 0.65rem;
    border-radius: 999px;
    font-family: monospace;
    font-size: 0.88rem;
    font-weight: 600;
    margin: 0.18rem 0.28rem 0.18rem 0;
}
.pill-given {
    background: #dbeafe;
    color: #1e40af;
    border: 1px solid #93c5fd;
}
.pill-derived {
    background: #dcfce7;
    color: #166534;
    border: 1px solid #86efac;
}
.pill-contra {
    background: #fee2e2;
    color: #991b1b;
    border: 1px solid #fca5a5;
}
</style>
"""


def _build_graphviz_dot(kb: KnowledgeBase, result: Result) -> str:
    """Create a DOT graph with safe ASCII node IDs for rules and derived steps."""
    lines = [
        "digraph InferenceChain {",
        "  rankdir=LR;",
        '  node [shape=box, style="rounded,filled", fontname="Helvetica"];',
    ]

    all_literals: set[Literal] = set(kb.facts) | result.facts
    for rule in kb.rules:
        all_literals.add(rule.antecedent)
        all_literals.add(rule.consequent)

    contradictory_atoms = {c.atom for c in result.contradictions}
    sorted_lits = sorted(all_literals, key=str)
    node_ids = {lit: f"n_{idx}" for idx, lit in enumerate(sorted_lits)}

    for lit in sorted_lits:
        node_id = node_ids[lit]
        label = str(lit)
        if lit.name in contradictory_atoms and lit in result.facts:
            lines.append(
                f'  {node_id} [fillcolor="#FEE2E2", color="#DC2626", label="{label}\\n(Contradiction)"];'
            )
        elif lit in kb.facts:
            lines.append(
                f'  {node_id} [fillcolor="#DBEAFE", color="#2563EB", label="{label}\\n(Given)"];'
            )
        elif lit in result.derived:
            lines.append(
                f'  {node_id} [fillcolor="#DCFCE7", color="#16A34A", label="{label}\\n(Derived)"];'
            )
        else:
            lines.append(
                f'  {node_id} [fillcolor="#F3F4F6", color="#6B7280", label="{label}"];'
            )

    for rule in kb.rules:
        src = node_ids[rule.antecedent]
        dst = node_ids[rule.consequent]
        lines.append(
            f'  {src} -> {dst} [style=dashed, color="#9CA3AF", label="rule"];'
        )

    for step in result.trace:
        src = node_ids[step.fact_used]
        dst = node_ids[step.derived]
        lines.append(
            f'  {src} -> {dst} [color="#16A34A", penwidth=2.0, '
            f'label="Step {step.number}: {step.rule_name}"];'
        )

    lines.append("}")
    return "\n".join(lines)


def _render_verdict_badge(verdict: str) -> None:
    """Render a color-coded status banner for the query verdict."""
    if verdict in (VERDICT_GIVEN, VERDICT_DERIVED):
        st.success(f"**Verdict:** {verdict}")
    elif verdict == VERDICT_REFUTED:
        st.error(f"**Verdict:** {verdict}")
    elif verdict == VERDICT_NOT_DERIVABLE:
        st.warning(f"**Verdict:** {verdict}")
    else:
        st.info(f"**Verdict:** {verdict}")


def _on_example_change() -> None:
    """Sync editor inputs whenever a preset scenario is selected."""
    selected = st.session_state["example_selector"]
    premises_text, query_text = EXAMPLES[selected]
    st.session_state["premises_input"] = premises_text
    st.session_state["query_input"] = query_text


def _clear_inputs() -> None:
    """Clear the premises and query editors."""
    st.session_state["premises_input"] = ""
    st.session_state["query_input"] = ""


def _append_premise() -> None:
    """Append the quick-add expression from session state to the premises editor."""
    cleaned = st.session_state.get("quick_add_expr", "").strip()
    if not cleaned:
        return
    current = st.session_state.get("premises_input", "").rstrip()
    st.session_state["premises_input"] = f"{current}\n{cleaned}" if current else cleaned
    st.session_state["quick_add_expr"] = ""


def _render_step_cards(steps) -> None:
    """Render inference trace steps as readable styled cards."""
    for step in steps:
        rule_text = html.escape(str(step.rule_used))
        fact_text = html.escape(str(step.fact_used))
        derived_text = html.escape(str(step.derived))
        rule_name = html.escape(step.rule_name)
        st.markdown(
            f'<div class="reasoner-card">'
            f'<span class="step-badge">Step {step.number}</span>'
            f'<span class="rule-badge">{rule_name}</span>'
            f'<div style="margin-top:0.45rem; font-family:monospace; font-size:0.95rem;">'
            f'From <b>({rule_text})</b> and <b>{fact_text}</b> &rArr; <b>{derived_text}</b>'
            f"</div></div>",
            unsafe_allow_html=True,
        )


def main() -> None:
    """Render the Streamlit application."""
    st.set_page_config(
        page_title="AI Logical Reasoner (MP & MT)",
        page_icon="🧠",
        layout="wide",
    )
    st.markdown(_CUSTOM_CSS, unsafe_allow_html=True)

    st.title("AI-Based Logical Reasoning Engine")
    st.caption(
        "Forward-chaining propositional reasoner applying Modus Ponens and Modus Tollens "
        "with step-by-step traces, contradiction checks, and minimal proof queries."
    )

    if "premises_input" not in st.session_state:
        first_key = next(iter(EXAMPLES))
        st.session_state["example_selector"] = first_key
        st.session_state["premises_input"], st.session_state["query_input"] = EXAMPLES[first_key]

    left_col, right_col = st.columns([1, 1.35], gap="large")

    with left_col:
        st.subheader("Input Premises & Query")
        st.selectbox(
            "Load Example Scenario",
            options=list(EXAMPLES.keys()),
            key="example_selector",
            on_change=_on_example_change,
        )

        premises_text = st.text_area(
            "Premises (one per line or comma-separated)",
            key="premises_input",
            height=220,
            help="Facts: P, ~P, !P, ¬P | Implications: P -> Q, P => Q, P → Q | Comments: # ...",
        )

        with st.expander("Quick-Add Fact or Rule"):
            qa_col1, qa_col2 = st.columns([3, 1])
            with qa_col1:
                st.text_input(
                    "Expression",
                    key="quick_add_expr",
                    placeholder="e.g. A -> B or ~C",
                    label_visibility="collapsed",
                )
            with qa_col2:
                st.button("Add", width="stretch", on_click=_append_premise)

        query_text = st.text_input(
            "Goal Query (optional)",
            key="query_input",
            placeholder="e.g. Q or ~P",
        )
        use_sympy = st.checkbox("Cross-check query with SymPy (optional)", value=False)

        btn_col1, btn_col2 = st.columns([2, 1])
        with btn_col1:
            run_clicked = st.button("Run Inference", type="primary", width="stretch")
        with btn_col2:
            st.button("Clear", width="stretch", on_click=_clear_inputs)

    with right_col:
        st.subheader("Reasoning Output")
        if not (run_clicked or premises_text.strip()):
            st.info("Enter premises on the left or pick an example scenario to begin.")
            return

        kb, errors = build_knowledge_base(premises_text)
        if errors:
            st.error("**Syntax / Validation Errors:**\n" + "\n".join(f"- {e}" for e in errors))
            return

        result = run_inference(kb)
        contradictory_atoms = {c.atom for c in result.contradictions}

        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Starting Facts", len(kb.facts))
        m2.metric("Rules", len(kb.rules))
        m3.metric("Derived Facts", len(result.derived))
        m4.metric("Contradictions", len(result.contradictions))

        if result.contradictions:
            st.error(
                "**Contradiction(s) Detected!**\n"
                + "\n".join(f"- {c.message}" for c in result.contradictions)
            )

        tab_trace, tab_graph, tab_premises = st.tabs(
            ["Inference & Query", "Inference Graph", "Premises & Guide"]
        )

        with tab_trace:
            if query_text.strip():
                st.markdown("**Query Evaluation**")
                try:
                    goal_lit = parse_literal(query_text)
                except ValueError as exc:
                    st.error(f"Invalid query literal: {exc}")
                else:
                    query_res = check_goal(kb, result, goal_lit)
                    _render_verdict_badge(query_res.verdict)
                    st.write(query_res.explanation)
                    if query_res.verdict == VERDICT_DERIVED and query_res.proof_path:
                        st.markdown("*Minimal Proof Path:*")
                        _render_step_cards(query_res.proof_path)

                    if use_sympy:
                        entailed = sympy_entails(kb, goal_lit)
                        if entailed is None:
                            st.info("SymPy is not installed; skipping cross-check.")
                        else:
                            extra = (
                                " (Note: under classical logic, a contradictory KB entails every formula.)"
                                if result.contradictions
                                else ""
                            )
                            st.caption(
                                f"SymPy classical propositional entailment for `{goal_lit}`: "
                                f"**{'Entailed (True)' if entailed else 'Not entailed (False)'}**{extra}"
                            )

            st.markdown("**Knowledge State**")
            given_pills = " ".join(
                f'<span class="fact-pill {"pill-contra" if f.name in contradictory_atoms else "pill-given"}">'
                f"{html.escape(str(f))} (Given)</span>"
                for f in sorted(kb.facts, key=str)
            )
            derived_pills = " ".join(
                f'<span class="fact-pill {"pill-contra" if d.name in contradictory_atoms else "pill-derived"}">'
                f"{html.escape(str(d))} (Derived)</span>"
                for d in sorted(result.derived, key=str)
            )
            if given_pills or derived_pills:
                st.markdown(f"{given_pills} {derived_pills}", unsafe_allow_html=True)
            else:
                st.info("No facts known or derived.")

            st.markdown("**Step-by-Step Inference Trace**")
            if result.trace:
                _render_step_cards(result.trace)
            else:
                st.info("No new conclusions were derived.")

        with tab_graph:
            if kb.rules or result.trace:
                st.caption("Blue = Given | Green = Derived | Red = Contradiction | Dashed = Rule | Solid = Inference Step")
                st.graphviz_chart(_build_graphviz_dot(kb, result))
            else:
                st.info("Add at least one rule or inference step to visualize the chain.")

        with tab_premises:
            st.markdown("**Parsed Premises**")
            premise_rows = [
                {"Type": "Fact", "Expression": str(fact)}
                for fact in sorted(kb.facts, key=str)
            ] + [
                {"Type": "Rule", "Expression": str(rule)}
                for rule in kb.rules
            ]
            if premise_rows:
                st.table(premise_rows)
            else:
                st.info("No premises entered yet.")

            st.markdown("**Accepted Syntax & Intentionally Unsupported Fallacies**")
            st.markdown(
                "- **Facts:** `P`, `~P`, `!P`, `¬P` (atoms start with a letter and allow digits/underscores)\n"
                "- **Implications:** `P -> Q`, `P => Q`, `P → Q` (single literal per side)\n"
                "- **Fallacies rejected:** Affirming the consequent (`P -> Q, Q ⊬ P`) and denying the antecedent (`P -> Q, ~P ⊬ ~Q`)"
            )


if __name__ == "__main__":
    main()

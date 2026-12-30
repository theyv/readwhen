---
title: Checks that look for losses do not know the rulebook
type: architecture
status: accepted
date: 2026-12-29
applies-to: [skills/readwhen/references/workflows/audit-agent-text.md, skills/readwhen/references/workflows/judge-text-against-rules.md, skills/readwhen/references/workflows/check-instruction-preservation.md, skills/readwhen/references/workflows/check-changed-citations.md]
revisit-when: evals show that one agent that knows every rule finds the same losses
---

# Checks that look for losses do not know the rulebook

## Context
An edit of agent text can lose an instruction or break a citation, and nothing fails. An early version of the audit let both through: it wrote a lost instruction into a note that nobody acted on, and one of its own proposals broke two citations of step numbers.

Reading a rule did not make agents apply it: in past sessions, most broken rules were rules that the agent had read. The author's own check does not close this gap: 9 of 19 "pass" claims were wrong.

## Decision
[joint] Every check reads the core rules (CORE-1 to CORE-6), and only the Rule Judge reads and applies the other rule files. At `full`, the audit lead chooses the checks that the change needs and starts each as a fresh agent, in parallel as far as the harness allows:

- The Rule Judge gives a verdict on each rule, one row per rule ID.
- The Preservation Check lists the old instructions before it reads the new text, then looks for each.
- The Citation Check searches for the text that points at each changed target.

At `light` there is only the Rule Judge. For a change, it compares each reworded or removed line with its base before it opens any rule file except the core rules.

A lost instruction that the goal of the change does not cover is always a proposal to restore it, never a note.

## Why
An agent that knows the rules tends to explain a loss as a fair cut. So the search for losses runs without them, or, at `light`, before them. A row per rule makes the Judge decide on each rule instead of only reading it. The search for citations can fill a context, so it gets its own agent.

## Rejected options
- One agent for all checks at `full`: its view of what to cut bends its view of what was lost.
- A second agent at `light`: it lists every old instruction again for a small change.
- No look at the old lines at `light`: nothing would check for a lost condition.
- No Preservation Check at `full` when the change only adds lines: this would have saved 2 of 35 past runs, and one real loss caused by an added line was seen by that check alone.

## Consequences
- Each lead of a `full` audit starts up to three checks. When its fixes change the text, up to two fix checks can follow, each with a new lead and its own checks.
- The checks run on the same text, so they do not see what the fixes break. At `full`, the fix check looks at that; at `light`, no agent does.
- When the lead cannot start agents, it runs the checks itself, with the Rule Judge last. The Preservation Check stays open when the lead has already read the new text or the diff.

---
title: Audit effort follows the risk of the change
type: architecture
status: accepted
date: 2026-12-30
applies-to: [skills/readwhen/references/knowledge/audit-levels.md, skills/readwhen/references/workflows/touch-agent-text.md, skills/readwhen/references/workflows/audit-agent-text.md, skills/readwhen/references/workflows/judge-text-against-rules.md]
revisit-when: evals show that a lower level misses serious defects, or that less work finds as much
---

# Audit effort follows the risk of the change

## Context
Every change to agent text ended with the same heavy audit. In 34 fully automated tasks, audits took 48.2% of the tokens (input without cache reads, plus output). In one task, audits cost 205k tokens and their lists of old instructions showed no change. Yet audits also found real defects.

## Decision
[human] The skill matches audit work to how critical the change is. It weighs what the change does to agent behavior and the possible harm. A change that changes little gets no extra agent. A risky change gets the full audit. Others fall between. The human can overrule the choice.

Today the levels are `none`, `light` and `full`, see [audit-levels.md](../../skills/readwhen/references/knowledge/audit-levels.md). The levels may change. The principle stays.

## Why
A check is worth its tokens only if it prevents a failure (CORE-1), and safeguards should grow with the stakes (CORE-6). It also spares the human from switching audits off by hand.

## Rejected options
- The same full audit for every change: small edits pay for work that finds nothing.
- No automatic audit: real defects would pass.
- Judging by size alone: one word can change what an agent may do.
- A risk score or change counter: costs tokens too.

## Consequences
- The author must judge the risk, and can judge it wrong.
- Small changes can add up, so the author looks at their sum at the end.
- A lighter audit can miss more. In past audits the Rule Judge raised only 1 of 22 accepted restores of lost text, but was told to leave that to another check. So in `light` the single Judge compares the old lines before it opens the rule files beyond the core rules. Evals have not measured this yet.

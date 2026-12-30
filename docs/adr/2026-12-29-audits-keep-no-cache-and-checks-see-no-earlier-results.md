---
title: Audits keep no cache, and checks see no earlier results
type: architecture
status: accepted
date: 2026-12-29
applies-to: [skills/readwhen/references/knowledge/audit-levels.md, skills/readwhen/references/workflows/audit-agent-text.md]
revisit-when: an eval shows that a check with history finds more, not less
---

# Audits keep no cache, and checks see no earlier results

## Context
In past automated tasks, an author and a later reviewer sometimes audited the same text twice. A cache of audit results, or a memory of earlier audits for the next check, looks like the obvious saving.

## Decision
[human] An earlier audit counts only for the same text, base, goal and rules, and only for what its successful checks covered. In every other case its results do not count. A check never gets an earlier report. Only what the human rejected stays rejected.

A fix check is part of the same audit. Its lead gets the open items and a line for each applied fix, and hands each check only what [audit-agent-text.md](../../skills/readwhen/references/workflows/audit-agent-text.md) lists for it.

## Why
A change in one file can make another, unchanged file wrong, often without a link between them, so a result per file goes stale without a sign. The owner also fears that a check which knows earlier results confirms itself. The proven waste is small: two cases, 164k of 17.5 million audit tokens.

## Rejected options
- A cache per file: misses the case above, and tracking the dependencies is most of an audit.
- A memory of earlier audits for the checks: invites self-confirmation.
- A risk score or a change counter: a system to manage audits that costs tokens itself.

## Consequences
The author's report names the changed files, their bases, the goal and the version of the skill, and the checks name the file versions they read, so another agent can see whether an earlier audit still counts. A second independent opinion always gets a new audit.

---
name: readwhen
description: "Design, write and audit agent instructions. Use whenever you create, change or review any Markdown file that instructs agents or that agents read as knowledge, or any agent instructions inside code or config, such as a prompt in a script, wherever they are, also when the edit is a small part of a code job. Examples: AGENTS.md, CLAUDE.md, any file of a skill (`SKILL.md`, `references/`, scripts), subagent definitions (also Codex `.toml` ones), prompts, workflows, rules, how-to guides and docs with steps for agents, and agent files under `.apm/`, `.claude/`, `.agents/`, `.github/` etc. When unsure whether agents read a text, use this skill. Use it also to design multi-agent systems such as orchestrators, and to decide where rules, decisions or notes for agents go. Not for text that only humans read."
---

# READWHEN

This file routes each task to a workflow or a rule file. Whatever the task, first read [core-rules.md](references/knowledge/core-rules.md): it holds the terms, the frame, the core rules that apply to every task (CORE-1 to CORE-6), and which other rule files to read.

## Session mode or delegated mode

In both modes, make the change of the Router's first row yourself, and start the audit of a review yourself: an agent between you and that work only takes a subagent level that the audit needs for its checks. For every other row, choose who does its work:

- **Session mode**: your session is mostly about this text, such as when the human edits a skill with you. Follow the row yourself.
- **Delegated mode**: the work is one job among many, such as in a session that also writes code or runs other tasks. Start a subagent that follows the row, so the rules do not fill your context, and show the human what it returns at the end. When you cannot start one, follow the row yourself. When you gave out more than one change, follow the section "Small changes add up" of [audit-levels.md](references/knowledge/audit-levels.md) at the end of the work.

When you are unsure, use delegated mode.

## Router

Follow every row that matches your work.

| Case | Follow or read |
|---|---|
| A typo, or a sentence the human gave word for word, that changes no behavior and no citation target, in a request that asks for no review. | Make the change yourself, and follow no other row for it: it needs no audit. |
| You create or change the files of a skill, an Instruction File or a multi-agent system, implementing a design included, or you review Agent Text and fix it. | the workflow [touch-agent-text.md](references/workflows/touch-agent-text.md), as the author. In delegated mode, start the author on a strong model with high effort; give it the workflow's path, the human's request and decisions in the human's words, the audit level and who named it, when someone did, and the stakes of the project (CORE-6) when you know them. It returns its outcome and what is open. |
| You review or audit Agent Text that exists, and change no file. | Start the audit yourself, as the section "Start an audit" of [audit-levels.md](references/knowledge/audit-levels.md) says: at `full` in mode `report`, or at `light` when the human asks for it. Give the scope and the human's request in the human's words. Show the human what it returns. |
| The user asks for a diagram of how a skill, a workflow or a multi-agent system works. | the workflow [draw-agent-algorithm.md](references/workflows/draw-agent-algorithm.md); in delegated mode, in a subagent on a cheaper model with high effort |
| You decide where a fact, a decision or a doc goes. | [context-and-knowledge-placing.md](references/knowledge/context-and-knowledge-placing.md); in delegated mode, as a rule look-up |
| Your task needs a rule you have not read, such as one a text cites, or you give advice about a rule or a design. | the rule file of its prefix or topic, as [core-rules.md](references/knowledge/core-rules.md) lists them; in delegated mode, a rule look-up: a subagent on a cheaper model with medium effort reads it and answers |

Every change to Agent Text, except one of the first row, gets an audit level: `none`, `light` or `full`. Its author chooses it by [audit-levels.md](references/knowledge/audit-levels.md).

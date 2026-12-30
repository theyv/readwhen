# Core rules

Read this file first, whatever brought you to this skill: [SKILL.md](../../SKILL.md) or a workflow. It holds the terms, the frame (how to look at an agent system), the core rules that apply to every task, and which other rule files to read. When you open a file of this skill, read all of it, not only its head or a line range.

## Terms

- Agent Text is any text an agent reads as instructions: Instruction Files, a skill's files, a prompt written for an agent, and similar text.

- An Instruction File is a file outside a skill that tells an agent how to work: an Auto-Loaded File or a Lazy-Loaded File.

- An Auto-Loaded File is an Instruction File the Harness loads without a pointer, for example `AGENTS.md` and `CLAUDE.md`: always (the global and root files), or when the agent works on matching files (a folder's file, or a file with a path condition).

- A Lazy-Loaded File is an Instruction File for one kind of work, such as `docs/db-rules.md`, that loads only through a Read-When Line.

- A Read-When Line is a link or a path to another file or folder that contains Agent Text or data, with words that say when to read it, so the agent can decide whether the current task needs it.

- A Harness is the tool that runs the agent, such as Claude Code, Codex or GitHub Copilot.

- Project Knowledge is what agents and humans need to know about a project but cannot read from its code, such as why something was done this way.

- A citation target is what other text points at: a path or a file name, a heading and its anchor, a rule ID, a step number. A citation points at one, such as a link, "CORE-2" or "step 07 of the audit". A change changes a target when it renames, moves, removes or renumbers it, puts another instruction under its number, or adds a second target that a citation could now mean, such as a second "step 7".

- The base of a changed file is a git ref or a path that holds its exact text before the change. A file the change created has no base: all its text is new. Only the Preservation Check and the Rule Judge of a fix check take its text from before the first fix of the audit as its base. A file the change deleted has only its base: all that text is gone.

## How to look at an agent system

Five ideas from PROSE, a set of design constraints for agent context:

- **Progressive disclosure.** Context loads in layers. What every task needs is always loaded; everything else sits one pointer away, behind a Read-When Line. The agent gets each piece when it needs it, not before.

- **Explicit hierarchy.** Instructions come in levels, from broad to narrow:
  1. user: the global files (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`), for every repository;
  2. repository: the root `AGENTS.md`, for every task in it;
  3. folder: an `AGENTS.md` in a subfolder, for work in that folder;
  4. kind of work: a skill or a Lazy-Loaded File (for example `docs/db-rules.md`), read when that work starts: a skill through its description, a Lazy-Loaded File through a Read-When Line.

  A broad level says what holds everywhere below it; a narrow level only adds detail for its case. Each fact sits on the broadest level where it is still true for every reader, and nowhere else. An agent can tell where a rule comes from and which one wins.

- **Reduced scope.** Size each job to what one agent can finish on its own in one context, without compacting (today roughly up to 300k tokens). Aim for the largest such job, not the smallest: split a big task across agents, but do not split a small one for its own sake. Models get better, and one agent with a big, coherent job is often the cheapest path.

- **Orchestrated composition.** Build from small parts with one job each (a skill, a script, an agent), joined by files and clear hand-overs, instead of one large prompt that does everything.

- **Safety boundaries.** An agent's setup decides what it may do, not a request in its prompt: a worker runs in its own worktree, a reviewer gets read-only tools, a script refuses a wrong state. Exact work goes to code, judgment stays with the agent, decisions stay with the human. A boundary must not add ceremony: where one mechanism can replace several steps, rules or checks, prefer it and remove them. How many boundaries a system needs depends on its stakes (CORE-6).

## Core rules for every task

- **CORE-1 No ceremony: light in its complexity.** A step, file, check, rule or agent exists only for a failure it prevents. Prefer removing to adding. A small, low-risk change takes the short path. In text, every line earns its place, whatever the length. Agents slide into ceremony easily, most of all in orchestration: extra phases, reviews, status files, subagents. When in doubt, leave it out.
  Why: every useful-looking addition weighs on every run, and files and rules only grow unless someone prunes them.

- **CORE-2 One home per fact.** Write a rule or a fact once, and link to it from other places. When two files disagree, fix one; do not add a third. After you change a fact, search for its old wording.
  Why: copies drift.

- **CORE-3 Fix the instructions, not only the output.** When the human states a rule or corrects an agent, put the rule into the Agent Text that agents read next time (an `AGENTS.md`, a skill, a Lazy-Loaded File), not only into the current result. A correction repeated in two sessions is a candidate rule; a one-time slip is not.
  Why: the human should never explain the same thing twice.

- **CORE-4 Facts are the agent's job; decisions are the human's.** Check the docs, the code or a cheap test before you ask. Write UNKNOWN instead of a guess. A rule that depends on how a Harness behaves states when it was checked, on which version, and the source; for example, "Claude Code reads AGENTS.md in subfolders" needs all three.
  Why: Harness behavior changes within weeks, and a wrong fact misleads every later session.

- **CORE-5 Decisions show who made them, and the options.** Tag a recorded decision `[human]`, `[agent]` or `[joint]`; never present your own choice as the human's. When several solutions are reasonable, list them with their trade-offs and your recommendation. At an approval, list your riskiest assumptions.
  Why: a guess recorded as the human's decision corrupts later steps, and the human skims.

- **CORE-6 Match the safeguards to the project's stakes.** The stakes are how much harm a mistake can do. Safeguards (boundaries, reviews, checks) grow with them: a simple app for personal use needs no confirmations built into code and no deterministic checkers; a shared or production system needs more.
  Why: a safeguard the stakes do not need is ceremony (CORE-1), and a missing one lets a costly mistake through.

## Marks in the rules

A rule marked [guideline] is good to follow but may be skipped: an audit rates it pass, partial or n/a, never fail, and a finding against it is minor or major, never blocking.

Text after [EXAMPLE], to the end of its line, shows one case of the point before it; it is not a rule.

## Which rule files to read

Read every file whose case matches your work; most work matches more than one. To look up a rule that a text cites, read the file of its prefix.

- [text-writing.md](text-writing.md) holds the WRITE rules. Read it for any Agent Text.

- [skills-designing.md](skills-designing.md) holds the SKILL rules. Read it when the work touches a skill: you create, edit or restructure it, or add a script to it. Its topics: a skill's layers and SKILL.md, the description, scripts and `--help`, a new skill or a workflow, portability and dependencies, Claude Code and Codex, a skill designed as a team (roles first) and its layout, where knowledge sits inside and across skills, file names, what code says instead of the text, shared workflows.

- [orchestration-designing.md](orchestration-designing.md) holds the ORC and SUB rules. Read it when the work touches a system of many agents or skills, such as an orchestrator or skills that ask each other for a judgement, or a skill or workflow whose agents start subagents. Its topics: a multi-agent system, hand-over through files, review, checks instead of reports, parallel writers, which actions need the human, state, skills that own their fields, asking another skill for a judgement, and a design whose agents start subagents.

- [context-and-knowledge-placing.md](context-and-knowledge-placing.md) holds the CTX and KNOW rules. Read it when the work touches an Instruction File, a Lazy-Loaded File, a Read-When Line, a folder's own `AGENTS.md`, foreign content you place, such as transcripts or fetched pages, or a fact, a decision or a doc you write down or move. Its topics: Auto-Loaded Files and Lazy-Loaded Files, what goes into each, Read-When Lines, one Auto-Loaded File per folder, foreign content, conflicts between levels, where Project Knowledge goes, and what docs may hold.

- [audit-levels.md](audit-levels.md) holds no rules: it says how much audit a change gets, how to start it and which findings to take. Read it only when SKILL.md or a workflow tells you to.

- [checked-facts.md](checked-facts.md) holds no rules: it holds the dated facts about Harnesses and tools that the rules rely on, each with its source. Read it when you check or change such a fact, or when you think a rule gets a Harness or a tool wrong; then check the fact again at its source before you act on it.

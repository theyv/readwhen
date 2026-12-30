# Skills designing: building a skill

Put each piece of a skill in the cheapest layer where it still works: the `description` (loaded in every session, it decides whether the skill starts), the body of SKILL.md (loaded on use), or the files in `references/`, `scripts/` and `assets/` (read, run or copied only when needed).

The terms, the frame for the whole system, the core rules that apply to every task (CORE-1 to CORE-6) and the list of the other rule files are in [core-rules.md](core-rules.md); read it first.

## Rules

- **SKILL-1 SKILL.md is short: it routes, and holds only what every run needs.** Target about 100 lines; up to about 250 when the routing needs it. In a skill with several cases, SKILL.md says which role or workflow takes which case, each behind a Read-When Line, so the agent opens no file just to find where to go. Rules that every case follows sit in one knowledge file that SKILL.md, every role and every workflow tell the agent to read first, not in SKILL.md, because an agent sent straight to a workflow (ORC-10) never reads SKILL.md. Work that only some runs need, even the most common one, sits in a workflow (SKILL-10); setup and other rarely read text sit in `references/`; templates sit in `assets/templates/`. The exception is a skill that stays flat (SKILL-10): it needs no routing, and its SKILL.md holds the whole work, with `scripts/` and `assets/` as it needs them.
  Why: the whole body loads on every use, a file split off only to be separate costs a read for nothing, and a rule kept only in SKILL.md is lost to an agent that starts in a workflow.

- **SKILL-2 Decide how the skill starts.**
  - The `description` says what the skill does and when to use it, then when not to; WRITE-10 says how to write it.
  - Decide whether the skill may start by itself. If not, turn implicit invocation off in both Harnesses: in Claude Code, set `disable-model-invocation: true` in the SKILL.md frontmatter; in Codex, set `policy.allow_implicit_invocation: false` in `agents/openai.yaml`.

  Why: the description is all an agent sees before it chooses, and a skill that must not start by itself still starts when nothing turns that off.

- **SKILL-3 Deterministic work goes into `scripts/`.** Put a step into a script when it is deterministic and at least one of these holds: it would fill the context (long output, large data), it repeats many times, or the agent would otherwise write the same snippet on every run. A script uses only the standard library of its language, never waits for input, and its exit code and message name the next step.
  Why: agents judge well and count badly, and a script costs no context until it runs.

- **SKILL-4 `--help` is the contract.**
  - The skill gives the commands of the default path ready to run, or their usage line, such as `tool sync <source> [--dry-run]`, so the agent does not read the help for them.
  - The skill never explains what a flag does or lists the output fields. For that, it points to the narrowest help, `<tool> <command> --help`, and when that help is long, tells the agent to search it, for example with `grep`. It may say what to do with an output.
  - When the help of a tool the human owns does not say enough, fix the help (SKILL-13).
  - When the help of a tool the human does not own lacks a fact the agent needs, such as a trap the help does not mention, the skill states only that fact. It never patches that tool, since a local patch is lost at the tool's next update.

  Why: text copied from the help goes stale when the tool changes; the help does not.

- **SKILL-5 A script or tool the human owns needs few commands and few calls.** This covers the skill's own `scripts/` and the human's other tools (SKILL-13). The skill never patches a tool the human does not own (SKILL-4); it may wrap that tool's commands in a script of its own (SKILL-3), and that script follows this rule.
  - Commands that always run together become one.
  - The command of a step runs that step's checks and saves its result, so the agent needs no second command to check or record the step.
  - A script adds a flag only when no default or automatic detection can decide. [EXAMPLE] `release.py changes` finds the last tag itself instead of taking `--since`.

  Why: every tool call costs a turn, and whatever the agent must remember, a flag or a check, it forgets.

- **SKILL-6 A new skill only for a new field.** New work goes as a workflow into the skill the human owns for that field (ORC-9); a new skill is created only when no such skill exists. [EXAMPLE] A release checklist is release work, so it becomes a workflow of the release skill, not a skill of its own.
  - The exception is work that must not start by itself, such as a deploy, when the rest of its skill may. Starting by itself is set for a whole skill at once (SKILL-2), so that work gets a skill of its own.

  Why: every installed skill puts its description into every session, and a field split across two skills has two homes for its knowledge.

- **SKILL-7 A skill that other people use carries what it needs, and nothing personal.**
  - It finds its files relative to its own folder, never by an absolute path.
  - It holds no configuration values, such as paths, accounts or keys, and no mapping from capability levels to models.
  - It names a model only when it needs that exact model (SUB-3).
  - It links nothing that a reader cannot open, such as a private repository.

  Why: an installed copy must work anywhere, and copying a skill must never copy someone's setup.

- **SKILL-8 Few dependencies, all declared.**
  - By default a skill needs no skill that ships apart from it. The agent that designs the skill adds such a dependency only after it asks the human and the human agrees to keep the two skills linked.
  - A skill that depends on another skill names it, fails loudly when it is missing, and never copies its content.
  - A skill that other people use needs only skills that are installed with it from a place those people can reach: skills that ship in the same package, or skills that a package manager such as APM, the Agent Package Manager, installs from the skill's manifest.
  - When a tool installs the skill, every dependency is declared in that tool's manifest, not only in the prose, for example in the `apm.yml` of APM next to SKILL.md.
  - When a package manager installs the dependencies, SKILL.md names it. When that tool is missing, the agent asks the human whether to install it, or to install the dependencies another way.

  Why: linked skills drift apart, especially when the human does not own both, and a copy drifts too. A dependency declared in the manifest at least installs with the skill.

- **SKILL-9 A skill works in Claude Code and Codex.** By default, design every skill for both Harnesses. Where a mechanism works differently in the two, such as invocation, hooks or nested Instruction Files, decide consciously and write the decision down where KNOW-1 says.
  - For a skill that other people use, the agent that designs it asks the human whether to support more Harnesses, such as GitHub Copilot or OpenCode, and checks those mechanisms in each one the human chooses.

  Why: a mechanism that works in one Harness may do nothing in another, and the skill then breaks without a sign.

- **SKILL-10 Design a skill as a team: roles first, then workflows, then knowledge.** Picture a department: `SKILL.md` is its head, the roles are its people, the workflows are everything its people can do, and the knowledge is what they know.

  ```
  <skill>/
    SKILL.md                                    the head: routing
    references/
      roles/<role>.md                           one agent each
      workflows/<workflow>.md                   a process that fits one file
      workflows/<workflow>/NN-<abbr>-<step>.md  a process of several steps
      workflows/<workflow>/<abbr>-<topic>.md    knowledge of that workflow only
      knowledge/<topic>.md                      knowledge of two or more workflows
      knowledge/<topic>/<abbr>-<part>.md        a topic of several parts
    scripts/
    assets/templates/
  ```

  - Design a skill with more than one kind of work in this order: first ask which stances the work needs (who judges, who changes, who checks), then what each does (the workflows), then what they know (the knowledge).
  - A role is a stance: one method and one authority, such as an auditor that only reads and judges, or a fixer that changes code. A workflow with a single stance that no other workflow uses needs no role; its own header says who does it and what it may do (CORE-1). Make a role when one stance runs two or more workflows, or when one workflow needs two or more stances. [EXAMPLE] The fix workflow of a security skill needs an auditor and a fixer, so both are roles.
  - The layout follows: a skill with roles uses the whole tree; a skill without roles but with two or more workflows uses `references/workflows/`; any other skill stays flat. Create a folder only when it has content (CORE-1).
  - `SKILL.md` is light (SKILL-1): it routes a request to a role, or straight to a workflow that no role owns, and keeps only what every run does. A head that consolidates the results of several roles loads that work from a workflow when it needs it.
  - A role file is light: who the role is, what it judges, which workflows it runs, when and why, what it never does, and which knowledge it always loads. One role may run several workflows and decides whether to run them itself or through subagents, inside the Harness's depth limit.
  - A workflow is a process that any role of the skill may run. It is whole: another skill asks for the whole workflow, never for one of its steps.
  - A workflow stays one file while it fits one. It becomes a folder when it grows too long for one file, or when it gets knowledge of its own (SKILL-11). In the folder, each step is a file numbered from `01`, even when the process is a single step, and the knowledge files have no number. [EXAMPLE] `workflows/release-check/` holds `01-rc-collect-changes.md`, `02-rc-run-tests.md` and `rc-version-rules.md`.

  Why: the workflows depend on the roles, and where knowledge sits depends on the workflows (SKILL-11), so a layer designed too early gets rewritten. In the team layout the human finds a file by its job.

- **SKILL-11 Knowledge sits with the work that reads it, and moves up when a second reader appears.** Put each piece of knowledge in the narrowest place that serves all its readers, as KNOW-1 does for a project:
  - read by one workflow: an unnumbered file in that workflow's folder (SKILL-10);
  - read by two or more workflows of the skill: `references/knowledge/`;
  - read by other skills too: it stays in the owning skill's `knowledge/`, and the other skills read it there (ORC-9);
  - rules that belong to no single skill's field, such as the ground rules of the whole system: in the `knowledge/` of the skill that the design names as their keeper, by default the skill in charge of the system (ORC-9). Every skill of the system follows them.

  Why: nobody knows in advance who will read a fact; moving it when a second reader appears keeps one home per fact without guessing.

- **SKILL-12 File names inside a skill say what the file does and how it differs.** A reader who sees all files of one folder together knows from the names what each file is for, and how it differs from the others. [EXAMPLE] In `workflows/`, `audit-code-changes.md` and `audit-dependency-versions.md` say how two audits differ; `audit-code.md` and `dependency-versions.md` do not.
  - The name of a role, workflow, knowledge file or step says what it is or does in at least two words, usually three, and more when it needs them; never one. [EXAMPLE] `release-notes-writing.md`, not `notes.md`.
  - A file inside the folder of one workflow or one knowledge topic starts with that folder's abbreviation (its initials, unique in the skill), so its name is clear outside the folder too. The files directly in `workflows/` and `knowledge/` take no abbreviation. [EXAMPLE] In `knowledge/security-guide/`, `sg-severity-levels.md` shows in an editor tab that it belongs to the security guide; `severity-levels.md` does not.
  - A step adds its two-digit number in front. The number and the abbreviation do not count as words. [EXAMPLE] `workflows/release-check/01-rc-collect-changes.md` is step 01 of the release-check workflow, whose abbreviation is `rc`.
  - Each file name is unique in the skill.

  Why: agents and the human find files by search and by the name in an editor tab, and the human reads the file tree to know where to look. Two names that do not say how their files differ make the reader open both.

- **SKILL-13 What code can decide, code says.** This rule covers a tool the human owns: built for their projects, whoever writes its code, the human or agents. When you are not sure who owns a tool, ask. Before you add text to the skill, check whether code can do the job:
  - an agent mistake found in review: a tool that refuses, or a safe default, when the project's stakes call for one (CORE-6);
  - a branch or a rare case that code can detect: the command prints what to do at that moment, and the skill keeps one line, "follow what it prints";
  - a command whose help does not say enough: fix that command's help (SKILL-4).

  Add text only when code cannot, and then follow WRITE-7 (grow a file by rewriting, not by appending). A code change outside your task goes to the human as a proposal.
  Why: a clause per case turns a step into a list of edge cases; printed text stays current and loads only when its case happens.

- **SKILL-14 A shared workflow names no caller.** For a workflow that several callers run (other workflows, roles or other skills), the workflow says what input it needs, not who calls it. A caller with different needs passes them as input, or keeps its exception in its own file.
  Why: a branch per caller makes the shared step long for every reader, and the same rule ends up in two files.

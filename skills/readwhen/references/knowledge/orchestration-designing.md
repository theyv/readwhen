# Orchestration designing: systems of many agents or skills, and subagents in a design

An orchestrated system is many small agents and scripts with narrow jobs, joined through files. An orchestrator is the agent that splits the work into jobs, hands them to worker agents and checks the results. Design the system for the case where any one agent is wrong, with boundaries matched to the project's stakes (CORE-6).

A subagent is an agent that another agent starts for a piece of work. It gets a fresh, smaller context and a smaller job than the main agent's. A design uses one to keep the main context clean, or to get a view not bent by what the main context already holds, not to look busy. What comes back should be small; what is big goes to a file.

These rules apply when you design, review or change a system:

- the ORC rules, when the system runs many agents, or when several skills form one system: they hand work to each other or share rules;

- the SUB rules, when any agent of the system starts a subagent, for example a skill whose workflow starts a fresh reviewer.

The terms, the frame for the whole system, the core rules that apply to every task (CORE-1 to CORE-6) and the list of the other rule files are in [core-rules.md](core-rules.md); read it first.

## Rules for a system of many agents or skills

- **ORC-1 Hand work over through files.** A job has one goal and one deliverable, sized so that its worker needs to ask no question. Its prompt points to files (the worker's protocol, the spec, the files it may change, the check command); it does not paste them.

- **ORC-2 Workers stay in their job.** A worker that finds a problem or has an idea outside its job does not act on it. It reports it in its result, or where the system collects such notes, and the orchestrator or the human decides what happens to it. A problem that blocks the job is part of the job. The worker fixes it only when the fix stays within the files it may change and clearly belongs to the job. Otherwise, or when in doubt, it stops and asks whoever gave it the job, even when its tools would allow the change.
  Why: a side fix changes files that no one planned or will review, and it can collide with another worker's job.

- **ORC-3 Review where it pays.** Review the spec, the plan, the jobs that others build on, and the integrated result, with a fresh read-only reviewer; where possible, a strong model from the other provider. Make it an adversarial review: the reviewer looks for what is wrong, not for confirmation. Give it the artifact, what the artifact must meet (the task, the spec and the human's decisions), and the rules to judge it by. Leave out the author's reasoning, a summary of the work, and the author's view of what is fine or done.
  Why: a reviewer that reads the author's view tends to confirm it, and misses the faults the author missed.

- **ORC-4 Trust mechanisms, not words.** Settle "done" by re-running the checks and comparing the diff with the files the job was given. Enforce limits with worktrees and read-only modes, matched to the project's stakes (CORE-6).
  Why: an agent's report is generated text, so it can say "done" or "the tests pass" when that is not true; a re-run check and a diff cannot.

- **ORC-5 Plan parallel writers around the files they share.**
  - With separate worktrees, two jobs may change the same file; plan who merges the branches and checks the result.
  - Without separate worktrees, two parallel jobs never change the same file.
  - Something the jobs share, such as an interface, a schema or a definition, is built once, by the first job that needs it; the others wait for it.
  - With worktrees, a file that many jobs change, such as an index or a lockfile, gets one owner job, unless its conflicts are trivial.

  Why: a merge can hide a conflict in meaning that each job's own checks miss.

- **ORC-6 Design which actions need the human.** [guideline] When you design a system, consider which of three groups each action belongs to:
  - taken on its own, such as reading files or running the checks;
  - set by the human for each run, such as merging the result or choosing between two reasonable designs;
  - hard stops, which always wait for the human, such as a push, a deploy, or deleting files the system did not create.

  Why: without this split, a system asks about everything or acts where it should not; and a push must never depend on how one run was set up.

- **ORC-7 The orchestrator usually does not implement.** [guideline] Implementation details poison the orchestrator's context and bend its later decisions.

- **ORC-8 Keep state only where it is needed; a record that a hand edit can break gets a tool.** State is what the system records about its progress, such as which jobs are done. Keep no separate record when the results and the commits already show the progress. Build a small tool that writes the record when it is large, has a strict format, has several writers, or is written by cheaper models that follow rules less reliably. From then on, change it only through the tool. Otherwise, keep a plain list by hand (CORE-1, CORE-6).
  Why: a broken record misleads every later session, but a tool that nothing needs is ceremony.

- **ORC-9 Each skill owns one field of expertise.** In a system of several skills, picture each skill as a department of a small agency, with its own experts and its own knowledge. The points below share one running case. [EXAMPLE] A security skill judges whether code is safe, and a release skill decides when to ship.
  - A step belongs to the skill whose field it is, even when another skill needs its result. [EXAMPLE] The security audit belongs to the security skill, although the release skill is the one that needs it.
  - The owner hands over its conclusion, not raw data for the other skill to interpret. [EXAMPLE] Security gives release an audit file: what is wrong, how serious it is, and where each finding is, such as a file and a line. It does not hand over the scanner's full output.
  - Another skill may read the owner's knowledge for its own work (SKILL-11), but never uses it to judge the owner's material or to overrule the owner's conclusion. [EXAMPLE] Release may read the security rules, for example to plan time for an audit. When it doubts how serious a finding is, it does not rate it by itself; it asks security (ORC-10).
  - A decision that needs the conclusions of several skills is made by the one skill whose job that decision is, like a manager, or by the human; the design names which. The other skills give their conclusions and recommend. The decider takes a conclusion as it is, but may decide against a recommendation. [EXAMPLE] Shipping is release's job: security says how risky the change is and may recommend waiting; release weighs this against the tests and the deadline, and decides.

  Why: a skill that judges another skill's field itself applies knowledge it does not own, and the system drifts from its design without anyone noticing.

- **ORC-10 Ask another skill for a judgement in a subagent, and send a well-scoped request straight to its workflow.** A skill that needs a judgement in another skill's field (ORC-9) starts a separate subagent for it.
  - A well-scoped request, one that a single workflow of the owner answers without the owner splitting the work, runs that workflow directly, with the role it names (SKILL-10), not through the owner's SKILL.md. [EXAMPLE] Release needs one change audited, so its subagent runs security's audit workflow directly.
  - A larger request, or one the asking skill is unsure about, goes through the owner's SKILL.md, which routes it. [EXAMPLE] Release wants a whole new product checked before its first launch, which needs several of security's workflows, so its subagent starts from security's SKILL.md.
  - The subagent returns a result file with the reasons and the evidence. The asking skill uses only the claims that cite their evidence, never edits the file, and never redoes the judgement. [EXAMPLE] Release uses a finding from the audit file only when it cites its evidence: the file and the line, and the reason for its severity.
  - Only when the Harness cannot start another subagent does the asking skill run the same work in its own context. By default, Claude Code allows three levels of subagents and Codex three active subagents at a time; [checked-facts.md](checked-facts.md#sub-rules) has the exact limits and their sources. [EXAMPLE] Release itself runs as a subagent at the depth limit, so it runs the audit workflow in its own context.

  Why: a subagent keeps the owner's judgement independent, and keeps its raw material out of the asking skill's context. Sending a well-scoped request through SKILL.md adds orchestration that it does not need (CORE-1), like asking the head of a department for a quick job that the right specialist can just do.

## Rules for subagents in a design

- **SUB-1 One agent by default; a subagent needs a reason.** [guideline] A design starts a subagent for one of three reasons:
  - work that can run in parallel;
  - work whose details the main agent does not need, so its context stays clean (SUB-2);
  - a check or a view that the main agent's context must not shape, such as a review (ORC-3).

  Why: agents tend to start subagents only to look thorough, and each hand-over costs tokens and loses detail.

- **SUB-2 Keep the main context clean.** Heavy reads, research and web searches go to subagents; the main agent reads their summaries: what it needs from the work, not the raw material.

- **SUB-3 Set model and effort on every spawn, by role.** Usually a cheaper model for research and mechanical work and a strong one for design and review.
  - Where a workflow or role file tells an agent to start a subagent, the same step names a capability level and an effort, not a model. [EXAMPLE] "Start a research subagent on a cheaper model, with medium effort."
  - The exact model comes from one mapping outside the skill, such as the human's configuration, an Instruction File or a routing script.
  - When no such mapping exists, the agent that designs the skill asks the human which way to go: build a mapping, let the agent pick a current model that fits the level, or leave model and effort out of the skill. The skill states that last choice once, in its SKILL.md.
  - A skill that needs one exact model, because only that model can do the work, names it and says why.
  - An agent that starts a subagent sets both on that call, by the same roles, also when no file tells it to, so the subagent never inherits them. The only exception is a skill whose SKILL.md says that the human chose to leave them out.

  Why: an inherited maximum burns the quota on routine work, and a model name written into a skill goes out of date with nobody to update it.

- **SUB-4 Research and prototypes run in subagents and write a file.** A research subagent writes its findings into a file, unless they fit in its reply; a prototype is always built by a subagent, into its own file or folder. Both return the path and a summary of what the main agent needs (SUB-2).
  - The file goes to a place where the project keeps such work, such as the task's folder or a research folder (KNOW-1), and the main agent tells the human its path.
  - When the subagent knows no such place, it writes to a temporary folder, such as the session's scratchpad, and the main agent asks the human where to keep the result.

  Why: the file keeps a record of what was found and why it was decided, which a later agent can read and build on; the main context also stays small.

- **SUB-5 Send follow-up questions to the agent that already holds the context.** Do not start a new agent that has to read everything again, unless one of the cases in SUB-6 applies.
  Why: the old agent already holds what it read; a new one must read it again.

- **SUB-6 Start a fresh agent when the old context is spoiled or the phase changes.** [guideline] The context is spoiled when the agent went down a wrong path, anchored on a rejected idea, or its context is close to the limit. A new phase needs a fresh agent when the earlier work would bend it, such as a review of that work (ORC-3).
  Why: a spoiled context bends every later answer, and the agent cannot unlearn what it holds.

- **SUB-7 Independent variants stay blind.** When a task asks for N variants from N subagents, none of them learns about the others; compare the results afterwards. One subagent that makes all the variants knows them all, and that is fine.
  Why: agents that see each other converge.

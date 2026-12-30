# Touch Agent Text: create or change a skill, an Instruction File or a multi-agent system

Use when: you create or change the files of Agent Text, such as a skill, an Instruction File, or the files of a multi-agent system, implementing a design included. Design advice that edits no file is not this case.  
Who: you, the author of the change, in session mode or in delegated mode ([SKILL.md](../../SKILL.md)). You may change every file the change needs. You write the text and apply the fixes of its audit; [audit-levels.md](../knowledge/audit-levels.md) says how much audit it gets and who decides on the findings.  
Output: the new text, and the report of step 12.

The changed files are every file the change creates, edits, deletes or renames, with the old path of each renamed file.

## Steps

01. **Load the rules.** Read [core-rules.md](../knowledge/core-rules.md) if you have not read it yet, then every rule file whose case it lists matches the change. Most changes match more than one.

02. **Read the whole of every changed file that already exists.** Do not search for the files that cite the changed files yet: step 07 or the audit finds them after the change.

03. **Keep the pre-edit base.** Before each part of the work, save each changed file's exact text, including staged, unstaged or untracked changes. Keep its first base since the last `full` audit for step 11.
    - A git ref serves as the base only when it holds that exact text.
    - Otherwise, and outside git, copy each changed file that exists before that part, the source of a rename included, into a new folder, and keep its relative path.
    - Before you write a file outside the changed files later, such as a citing file, keep its current text as its base and add it to the changed files.

04. **Design the skill or system first.** Run this step only when the change creates a skill or a multi-agent system, or restructures one; skip it for an edit of existing text.
    - Design in the order of SKILL-10: first the stances the work needs (who judges, who changes, who checks), then the workflows, then the knowledge.
    - Before you write, settle with the human the decisions the rules leave to the human: whether the skill may start by itself (SKILL-2), dependencies on skills that ship apart (SKILL-8), Harnesses beyond Claude Code and Codex for a skill that other people use (SKILL-9), and the model mapping or its absence (SUB-3). When you cannot ask the human, such as in delegated mode, take them from the decisions you were given; when one is missing, write nothing and end `incomplete`, with each missing decision, its options and your recommendation (CORE-5).
    - When the human asks for a diagram of the planned tree or flow, follow [draw-agent-algorithm.md](draw-agent-algorithm.md).

05. **Write the text.** Apply the rules of the files from step 01. Run steps 06 to 10 after each coherent part, not after each edit. When the human is not there, as [audit-levels.md](../knowledge/audit-levels.md) defines it, finish them before others build on that part.

06. **Choose the audit level.** Read audit-levels.md, and choose the level for the finished diff.

07. **Check your work at every level.** Read the diff and check links and tests. For each changed citation target that no Citation Check will cover, search for its old name or number and fix affected citations. Repeat after step 09 for targets changed by fixes.

08. **Start the audit, at `light` or `full`.** Start the Rule Judge of [judge-text-against-rules.md](judge-text-against-rules.md) at `light`, or the audit lead of [audit-agent-text.md](audit-agent-text.md) at `full`, as the section "Start an audit" of audit-levels.md says. The bases are those that step 03 saved before the part you audit.
    - When the user asked for a review, this audit is that review: run no separate one, and give it the whole scope the user asked to review, also when you fixed one typo or changed no file.

09. **Apply the fixes, word for word.** Change no other line (WRITE-7). Which findings to apply is in the section "Take or skip a finding" of audit-levels.md; at `full` in mode `auto`, the lead has already chosen them.
    - At `full`, before you apply the first fix of the audit, keep the exact text of each file that the change created, for step 10.
    - Find each fix's `Before` text at its `file:line`, counted in the text the checks saw, and apply it only at that place. Do not apply it when it is not there, or when the line does not settle which of several places it means.
    - Two fixes that change the same text conflict: when the human is there, ask them to pick one before you apply either; otherwise the first one applied stands. Never merge two fixes into text that nobody proposed.
    - Report each fix that you did not apply, with why.

10. **Run the fix check, at `full`, when step 09 changed the text.** Start a new lead as in step 08, with the same bases, and the text that step 09 kept as the base of each created file: fixes never move a base. Give it also what its workflow lists for a fix check, the names of the created files included. Apply its fixes by step 09.
    - When one of the fixes you applied from it was serious, run a second fix check. It is the last one: apply its fixes by step 09, and say in the report that no check saw the serious ones.

11. **In session mode, or when you wrote more than one part, check the sum once at the end.** Follow "Small changes add up" in audit-levels.md. Run any combined audit by steps 08 to 10 from the bases before the first of those changes.

12. **Report.** Tell whoever started you, at every level:
    - the level and its reason;
    - which checks ran, the failed ones included, what each covered, and where the reports are;
    - what you applied, and each skipped finding with the reason;
    - the notes of the reports;
    - the changed files, the first base of each from step 03, and the goal;
    - the version of this skill, such as a commit or a hash of its rule files.

    End with the outcome and what is open, as the section "What stays open" of audit-levels.md says.

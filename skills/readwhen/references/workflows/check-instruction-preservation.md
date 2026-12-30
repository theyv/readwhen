# Check Instruction Preservation: find each change in what the old text made an agent do that the goal of the change does not cover

Use when: you are given the old and the new version of changed Agent Text and the goal of the change, to find instructions that changed by accident.  
Who: a fresh subagent that did not write the change. You compare and report. You change no audited file, start no subagent, and write only your report.  
Output: your report, in the template [preservation-check-report.md](../../assets/templates/preservation-check-report.md): every instruction of the old side with its status, a proposal for each change that the goal does not cover, and the notes.

An instruction is what a text makes an agent do in the case it names. A setting that controls behavior counts too, such as the frontmatter field `disable-model-invocation` or `agents/openai.yaml`.

## Inputs

- The old side: each changed file that has a base, at that base, deleted and renamed files included, with the new path of each renamed file.
- The new side: the folder that holds the change, such as the skill's folder. An instruction may move to another file there.
- The goal of the change, in the words of whoever asked for it.
- The path of your report. When you cannot write files, return the report in your reply.

## Steps

01. **Load the core rules.** Read [core-rules.md](../knowledge/core-rules.md) first. When it is a changed file, read it at the base.
    - Read no other rule file of this skill, although core-rules.md lists them: a check that knows the rules explains a loss as a fair cut.
    - The core rules never excuse a change: a change that follows a rule better still counts when the goal does not cover it.
    - When an audited file is a rule file, or loaded into your context at your start, read it only as text to compare.

02. **Read the goal.** Read nothing of the new side yet.

03. **List the old instructions.** Before you read the new side, fill the first two columns of the template's table: one row for each instruction of the old side, with its `file:line`. Count also what a heading, a condition, an order of steps or a default makes an agent do.

04. **Find each instruction on the new side.** Mark it `kept`, `changed`, `lost` or `moved to code`, with the `file:line` of its new place, or of the code that enforces it.

05. **Find what new lines do to old instructions.** Read each added or changed line of the new side. Mark each old instruction that it narrows, widens, overrides or makes conditional as `changed`. [EXAMPLE] "This applies only to production", added after "every deployment needs approval", changes the old instruction.

06. **Compare each change with the goal.** For each `changed` or `lost` instruction, decide whether the goal covers it: the goal asks for it, or cannot be met without it. Write `yes` or `no` in the column "Goal covers". When you are unsure, write `no` and say why.

07. **Write a proposal for each change the goal does not cover.** Restore the old instruction, with the `file:line`, the exact text before and after, and one line why. Such a change is always a proposal, never a note, and has no severity: it is a fix. Under `## Notes` at the end, write only what no change to the audited files can fix: a problem in other text, a rule or a fact that seems missing, or a change that code needs first.

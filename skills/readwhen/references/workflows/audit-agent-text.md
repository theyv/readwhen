# Audit Agent Text: size the audit to the change, run the checks in fresh agents, and decide on their findings

Use when: you are started as the audit lead of a change to Agent Text, or of a review of it.  
Who: you, the audit lead: a fresh subagent that did not write the text. You choose and start the checks and decide on their findings, but you never change the audited text: whoever started you applies the fixes.  
Output: your reply of step 07: one list of fixes, or of every finding in `report` and `interactive`, what is open, and the outcome.

## Inputs

- The changed files, with the old path of each renamed file, and the base of each, as core-rules.md defines it. A review with no change has none.
- The goal: what the human asked the change to do, in their words where you have them.
- The known project stakes (CORE-6) and the human's decisions that bind the text.
- The scope: for a review, what the human asked to review; otherwise the changed files.
- The mode, which says who picks the fixes:
  - `auto`: you, by step 06;
  - `interactive`: the human, from all the findings;
  - `report`: nobody; you hand the findings over.
- For a fix check:
  - whether this is the second fix check;
  - which files the change created;
  - one line for each fix applied so far: the file it wrote, and whether it restored old text word for word, fixed a citation, only cut or reworded text, or was meant to change what the text makes an agent do. For a change of behavior, the line says what the agent should now do differently;
  - for each fixed citation, its `file:line` now and what it is meant to point at, as its proposal says;
  - what the human rejected;
  - each open item, with the details that step 07 lists for one. A check that failed affects its whole scope.
- Any earlier report supplied for the same text.

## The checks

| Check | Workflow | Model and effort |
|---|---|---|
| Rule Judge | [judge-text-against-rules.md](judge-text-against-rules.md) | a cheaper model with high effort, because cheaper models found real issues in this check; a strong model with high effort for its first run on a broader change, such as a rebuild, a change across several workflows or files, or a review of a whole skill or project, but never for a second run or in a fix check |
| Preservation Check | [check-instruction-preservation.md](check-instruction-preservation.md) | a cheaper model with high effort |
| Citation Check | [check-changed-citations.md](check-changed-citations.md) | a cheaper model with medium effort |

## Steps

01. **Load the core rules and the audit levels.** If you started here without [core-rules.md](../knowledge/core-rules.md), read it first. Then read [audit-levels.md](../knowledge/audit-levels.md).

02. **Settle the inputs.** When no mode is given, use `report` for a review and whenever whoever started you may not change files; otherwise `auto`. Choose a folder for the reports, as the section "Start an audit" of audit-levels.md says. When you cannot write files, the checks return their reports in their replies.

03. **Choose what the change needs.** Judge it from the diff. Leave out what an earlier audit settled, as the section "An earlier audit" of audit-levels.md says.
    - The Rule Judge, on the diff of a change or on the whole scope of a review. Do not ask it to compare the old lines: the Preservation Check does that.
    - Also the Preservation Check, whenever a changed file has a base: an added line can narrow an old one.
    - Also the Citation Check, when the change changed a citation target.
    - In a fix check, run these on all files fixed so far, against their bases:
      - the Rule Judge on the diff, unless the fixes only restored old text word for word or fixed citations;
      - the Preservation Check, as above;
      - the Citation Check, when a fix fixed a citation or changed a citation target;
      - each check an open item names, also on the files that item affects. A Rule Judge retry keeps the whole-text or diff setting of the failed run.

04. **Start the chosen checks.** Start each as a new subagent, never as a fork of your context, with the model and effort of its row in "The checks". Give each its workflow's path, the inputs that workflow lists, each file as its path, and its report's path. Start as many at a time as the Harness allows ([checked-facts.md](../knowledge/checked-facts.md)), and the rest as others end.
    - Give none of them a summary of the work, a view of what is fine, or another check's findings (ORC-3).
    - In a fix check, give the Citation Check each fixed citation's `file:line` and what it is meant to point at. For a file that the change created, give it each target that the fixes changed, old and new, but no base. Give the Preservation Check the goal plus the line of each applied fix meant to change what the text makes an agent do; never the line of a cut or a rewording, whose losses this check must catch.
    - Start the Preservation Check as a subagent that reads files whole, not excerpts. It must read the old text before the new, so when an audited file loads into a subagent at its start, such as the project's `CLAUDE.md` in Claude Code (checked-facts.md), start it as a subagent that does not load that file, such as a subagent whose definition sets `omitClaudeMd: true`. Where the Harness has none, the Preservation Check stays open.
    - Follow "Start an audit" in audit-levels.md for each check's tools, reports and instructions.
    - When you cannot start a subagent, such as at the depth limit of the Harness, follow the checks' workflows yourself, the Rule Judge last: the rule files it reads would bend the other checks. Run the Preservation Check first, and only when you have read neither the new text nor the diff and no audited file loaded at your start; otherwise it stays open. So when you know at step 03 that you cannot start subagents, and the list of changed files still calls for the Preservation Check, run it before you read the diff. Say in your reply which checks no fresh agent ran.

05. **Collect the reports.** Follow the section "When a report comes back" of audit-levels.md. Before you count a Preservation Check or a Citation Check as failed for a report that is not usable, ask the same check once to fix it (SUB-5).

06. **Decide on each finding, by the mode.** Leave out a finding that repeats one the human rejected. An open item of the previous pass stays open unless a check of this pass shows it resolved: then say which.
    - In `report` and `interactive`, decide nothing: list every finding as its check wrote it, each number prefixed with its check, such as J2, P1 or C3.
    - In `auto`, follow "Take or skip a finding" in audit-levels.md as when no human is there.

07. **Reply.** Tell whoever started you:
    - which checks ran, the failed ones included, what each covered, and where the reports are;
    - the fixes, or in `report` and `interactive` every finding, each with its check's number, its severity when it has one, and its proposal word for word: the `file:line` and the exact text before and after;
    - what you skipped and why;
    - what is still open, each item with its check, what that check covered, the files it affects and their bases;
    - the notes of the reports.

    On the second fix check in `auto`, report unresolved serious findings as open, never as fixes to apply. Other fixes and findings that you hand over do not count as open. End with the outcome under "What stays open" in audit-levels.md.

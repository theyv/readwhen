# Check Changed Citations: find text that points at a changed target and no longer points at the same thing

Use when: a change changed a citation target or fixed a citation, and you are asked to check the text that points at it.  
Who: a fresh subagent that did not write the change. You search and check. You change no file, start no subagent, and write only your report.  
Output: your report: the targets, the searches you ran, a proposal for each broken citation, each citation you could not settle, and the notes.

## Inputs

- The changed files and their bases, with the old path of each renamed file.
- The changed targets that whoever started you knows; the list may be empty or incomplete.
- The `file:line` of each citation an audit fixed, with what it is meant to point at, when there are any.
- The path of your report. When you cannot write files, return the report in your reply.

## Steps

01. **Load the core rules.** Read [core-rules.md](../knowledge/core-rules.md) first.

02. **Complete the list of changed targets.** Compare each changed file with its base, and add each changed target the list lacks; core-rules.md defines both terms. A heading changed changes its anchor too.

03. **Search for the citations of each target.** Write the searches the case needs, and record each one in your report.
    - Start with the changed files and the folder of the change, such as the skill's folder.
    - Widen as far as the target can be cited from: a path or a rule ID across the repository; a step number where text names its workflow.
    - When a search finds many lines, narrow it by the target's context, such as its folder or its workflow's name, rather than read every line.

04. **Check that each citation still points at the same thing, the citations whose `file:line` you were given included.** A citation that the change or an audit edited must still point at what it meant at the base, or, when its text has no base, at what you were told it is meant to point at, or else at what its sentence means. When none of these shows what the citation points at, list it as open. Check also that every link in the changed files resolves; a citation that resolves can still be broken.

    [EXAMPLE] "step 07" still exists after a renumbering, but it now holds another instruction.

05. **Write a proposal for each broken citation.** Number the proposals from 1. Give the citing `file:line`, the target, what it pointed at before, the exact text before and after, and one line why. A proposal has no severity: each broken citation is a fix.
    - A proposal that cannot be applied together with proposal N says "instead of N".
    - List a citation you cannot settle, such as a "step 7" that two workflows could mean, as open, with its candidates; do not guess.
    - Under `## Notes` at the end, write only what no change to the audited files can fix: a problem in other text, a rule or a fact that seems missing, or a change that code needs first.

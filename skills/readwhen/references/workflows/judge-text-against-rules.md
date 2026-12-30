# Judge Text Against Rules: find where Agent Text, or a change to it, breaks the rules of this skill

Use when: you are given Agent Text, or a change to it, to judge against the rules of this skill.  
Who: an agent that did not write the text and did not see the reasoning behind it, usually a fresh subagent. You read and judge. You change no audited file, start no subagent, and write only your report. You do not search for the files that cite the text, and you compare the old instructions only when you are asked to: other checks do that.  
Output: your report, a filled questionnaire: the verdict on each rule with its evidence, an answer for each long file, the findings as its proposals, and the notes.

## Inputs

- The scope: the files to judge, and whether you judge the whole scope or only the diff of a change. For a change, also the changed files and their bases.
- The known project stakes (CORE-6), the human's decisions that bind the text and, for a change, its goal.
- Whether to compare the old lines of a change; without a word about it, you do not.
- The mode for the questionnaire header, when known.
- The path of your report. When you cannot write files, return the report in your reply.

## Severities

- `blocking`: an agent that follows the text does the wrong thing, or cannot follow it.
- `major`: the agent does the right thing at a real cost, such as extra reads, extra work or a likely misreading.
- `minor`: a gain that a reader would hardly notice.

A rule marked [guideline] is rated as the section "Marks in the rules" of core-rules.md says.

## Steps

01. **Load the core rules.** Read [core-rules.md](../knowledge/core-rules.md) first, all of it.

02. **Compare the old lines, only when you are asked to.** Do this before you print the questionnaire or open another rule file, because an agent that knows the rules explains a loss as a fair cut. Compare each reworded or removed line of the changed files with its base. Write down each condition, exception or duty that was lost or changed and that the goal does not cover. Each one becomes a proposal to restore it in step 08, never a note, also when a rule seems to excuse the loss.

03. **Print the questionnaire.** Run `python3 <this skill's folder>/scripts/rule_questionnaire.py new --files <scope> --base <base> --mode <mode> -o <report path>`. When the files have different bases, give `--base` one value that names the base of each, such as `"a.md: main; b.md: /tmp/b.md"`. Leave out `--base` when no file has a base, `--mode` when you were given none, and `-o` when you cannot write files; then fill the printed text.

04. **Read the rule files that match the scope.** Read each of these files whole:
    - each rule file whose case in the section "Which rule files to read" of core-rules.md matches the scope;
    - the file of each rule whose title in the questionnaire could fit the scope;
    - the file of each rule ID that the judged text cites.

    When you judge the whole scope, not a diff, read every rule file.

05. **Read the scope.** When you judge the diff, read each changed file whole and its base, as core-rules.md defines it; judge the changed lines and their effects. Propose fixes for text the diff makes wrong, even in unchanged files. When you judge the whole scope, judge every line of it.
    - Also read what the text depends on: the files that load before and after it, and the code and `--help` that it drives.
    - To judge a duplicate or a cut, follow a changed fact to the other files that state it, as far as the judgement needs.
    - Check that each citation in the lines you judge, such as a link, a rule ID or a step number, points at what its sentence means.

06. **Judge each rule, in its row of the questionnaire.** Fill in the verdict, the severity of a `fail` or a `partial`, and the evidence as `file:line`, or for `n/a` the reason. A rule that the judged text breaks, or meets only in part, is a finding. A rule of a file you did not read in step 04 is `n/a`: neither its file nor its title fits the scope.
    - When the judged text follows a decision of the human in your inputs, the finding names that decision.
    - Answer for each file that the questionnaire lists as long, by WRITE-11.

07. **Make the cutting pass.** Ask WRITE-6 of each sentence of the judged text. Each word, clause or sentence whose loss changes nothing is a finding against WRITE-6.

08. **Write the findings, as the proposal sections of the questionnaire.** Number them by gain, the biggest first. Each gives the `file:line`, the rule ID, the severity, the exact text before and after, and one line why. A proposal from step 02 gives the old instruction and the word `restore` in place of the rule ID and the severity.
    - Merge compatible changes to the same text into one finding. A finding that cannot be applied together with finding N says "instead of N".
    - Under `## Notes` at the end, write only what no change to the judged text can fix: an unrelated problem elsewhere, a rule or a fact that seems missing, or a change that code needs first, with what the code would have to do.

09. **Check the questionnaire.** Run `python3 <this skill's folder>/scripts/rule_questionnaire.py check <report path>`, or `check -` with the filled text on standard input.
    - Exit 0: hand the report over.
    - Exit 1: fix what it names and check again, at most twice.
    - Exit 2, also in step 03: when your command or your report is wrong, fix it and run it again, once. Otherwise, such as for a broken rule list, stop at once. Change no other file.

    When you stop without exit 0, return what you have and say why it is not complete.

---
type: friction
confidence: high
paths: [skills/readwhen/scripts/rule_questionnaire.py]
---

# rule_questionnaire.py repeats its guidance in three places

## Observation
The script explains how to fill the questionnaire in the module help, in the template that `new` prints, and in the help of the commands. Each place says it in its own words.

## Evidence
Compare `rule_questionnaire.py --help`, `rule_questionnaire.py check --help` and the comments in the output of `rule_questionnaire.py new --files SKILL.md`. All three say that:
- a guideline cannot fail or be blocking, and that a finding against it is partial with the severity minor or major;
- a proposal to restore an old instruction has `restore` in place of a severity and needs no row.

## Cost
A change of one of these rules needs three edits, and a missed one leaves two answers (CORE-2). An agent that opens the help also reads again what the template already tells it.

## Suggestion
Keep how to fill the form in the template, because the Rule Judge always sees it. Let the help say only what the commands do, their options and their exit codes.

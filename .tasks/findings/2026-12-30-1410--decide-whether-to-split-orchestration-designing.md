---
type: follow-up
confidence: medium
paths: [skills/readwhen/references/knowledge/orchestration-designing.md]
---

# Decide whether to split orchestration-designing.md

## Observation
`orchestration-designing.md` has 2,242 words, over the signal of about 2,000 words in WRITE-11. That rule keeps a long file whole only when its usual reader needs all or most of it. Nobody has checked that for this file.

It holds two rule families: ORC, for systems of many agents or skills, and SUB, for subagents in a design. A skill whose workflow starts one fresh reviewer needs the SUB rules, but its author reads the ORC rules too.

## Evidence
`wc -w`: the ORC section has about 1,330 words, the SUB section about 680. The introduction of the file says when each family applies.

## Cost
When the usual reader needs only the SUB rules, each such reader loads about 1,330 words for nothing.

## Suggestion
Find out who usually reads the file, and judge it by WRITE-11. A possible split: one file for ORC, one for SUB. Keep the rule IDs, and update the list of rule files in `core-rules.md`.

`skills-designing.md` (2,424 words) stays whole: all its principles belong in one file [human].

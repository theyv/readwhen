# Rule questionnaire

Files: SKILL.md, references/
Base: main
Mode: auto
Long files: none

Summary: pass 5 · partial 2 · fail 1 · n/a 2 · proposals 2

| Rule | Verdict | Severity | Evidence | Proposal |
|---|---|---|---|---|
| CORE-1 First core rule | pass |  | SKILL.md:8 |  |
| CORE-2 Second core rule | fail | major | SKILL.md:9 | 1 |
| ROUTE-1 A rule in SKILL.md | pass |  | SKILL.md:7 |  |
| ZED-2 Listed before ZED-1 | partial | minor | a-writing.md:3 | 1, 2 |
| ZED-1 Second in this file | n/a |  | no workflow in the change |  |
| ALPHA-1 A title with a \| pipe | pass |  | b-skills.md:3 |  |
| MARK-1 [guideline] A guideline | partial | major | c-marks.md:3 | 2 |
| MARK-2 A maybe-guideline | pass |  | c-marks.md:4 |  |
| MARK-3 Example before the mark | n/a |  | no case in the change |  |
| MARK-4 Mark not first | pass |  | c-marks.md:6 |  |

## Proposals

### Proposal 1: SKILL.md:9 · CORE-2 · major

Why: the rule says two things.

Before:

    Text that continues on a second line.

After:

    Text on one line.

### Proposal 2: a-writing.md:3 · ZED-2 · minor

Why: the title is long. Instead of 1.

Before:

    | ZED-1 | pass |  |  |  |

After:

    Listed first.

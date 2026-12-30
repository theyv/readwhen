---
adr_folder: docs/adr
---

# Repo profile

<!-- Facts only. Do not repeat what AGENTS.md or CLAUDE.md already say; link them instead. -->

## Project Stakes
- Who uses it and why: The owner, daily, and anyone in the public, to design, write and audit instructions for AI agents.
- Acceptable breakage: Small edge cases. It must not burn tokens for nothing.
- Backward compatibility: None, except rule IDs such as WRITE-6: other skills or archived tasks may cite them.
- What matters now: Distribution, and measuring how well the skill works (evals).
- Don't build: An own linter, an app, hooks, support for every tool.
- So build it like: A solid personal tool, ready for its first public users.

## Validation commands
- Full suite: `/usr/bin/python3 -m unittest discover -s tests` (the scripts' unit tests, a few seconds)

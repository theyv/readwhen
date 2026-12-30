# Text writing: rules for any Agent Text

Agent Text has two readers. The agent acts on each sentence, in every run that loads it. The human reviews the text and fixes it. Write each line so that the agent does the right thing in the case the line names, and the human understands it on the first read. These rules hold for every Agent Text, whatever its topic.

The terms, the frame for the whole system, the core rules that apply to every task (CORE-1 to CORE-6) and the list of the other rule files are in [core-rules.md](core-rules.md); read it first.

## Rules

- **WRITE-1 Plain words.** Active voice, one term for one meaning; no glossary (WRITE-8 says where a term is defined). One artifact language per repository.
  Why: a synonym splits every search, and agents and the human read every line.

- **WRITE-2 Write a rule so it cannot be misread.** Say what to do, in which case, and why. A reviewer must be able to say whether a text or a system passes or fails it; a guideline is the exception (WRITE-9). When the clearest wording of a point may still be misread, give that point a short example and mark it, for example with "[EXAMPLE]". A point that is clear without an example gets none.
  Why: agents misread a loose rule; "ask before risky changes" names no case, so the agent judges every change risky. Examples stay few because an agent copies their details into its own work, even where they do not fit.

- **WRITE-3 Names say what they do.** Name modes, settings, values and headings from the user's side (for example `critical-only`, not `mode-b`). In text the human reads, explain an internal term once (WRITE-8) or replace it.
  Why: a name from the user's side says what it does; `mode-b` sends every reader to look it up.

- **WRITE-4 A human understands it on the first read.** A human who opens a skill or an Instruction File must understand each step on the first read. Write in about half of ASD-STE100 (Simplified Technical English). The habits below are that half, so do not look up the rest:
  - an instruction in the imperative, one per sentence;
  - an instruction that holds only in some cases starts with that case;
  - no sentences with many clauses, no nested parentheses, no chains of colons or semicolons;
  - items with details go into a list, with sublists where they group, not into one long sentence;
  - keep the articles and linking words: telegraph style makes the human read twice.

  Aim for a median of about 25 words per step of a workflow. Do not count words while you write.
  Why: the human reviews and fixes these files, and text they cannot read gets no review.

- **WRITE-5 One step, one action; one rule, one concern.** A step does one action. A rule covers one concern, which its head names, and every bullet is a part of it. A new concern gets its own step or rule, not a clause in an old one.
  Why: a step that does two things hides its second action, and a rule with two concerns is found under only one of them.

- **WRITE-6 Every sentence changes what the agent does or how it judges.** In text an agent acts on, ask of each sentence what the agent does to obey it.
  - A sentence that changes nothing goes. A description of how code works inside is often one, when the agent can read it from one place in the code.
  - A sentence that makes the agent do work nobody needs goes too, such as "state your estimate", which can send the agent through the whole repository.
  - A why or a definition stays when it changes how the agent judges a case; an example follows WRITE-2.

  Why: every sentence loads on every use, and a needless order can cost a whole run of work.

- **WRITE-7 Grow a file by rewriting, not by appending.** When you change Agent Text:
  - a new case of a concern the text already covers is rewritten into its step or rule, so it reads as if it was always there, not added below as a patch, such as "Note: in case X, also do Y";
  - an exception goes at the end of the rule it limits, as a sentence or a bullet;
  - change every line the change needs, wherever it is: the steps it touches, a new step, and what points to them;
  - leave every other line as it is, with its line width; never re-wrap.

  Why: appended patches grow faster than anyone prunes them (CORE-1), and re-wrapping hides the real change in the diff.

- **WRITE-8 Define a term an agent could read another way.** Give it a one-line definition where the agent first meets it, in the order the files load.
  - A file that always loads after the definition does not repeat it (CORE-2).
  - A file that can load without it defines the term itself.

  Why: an agent reads an everyday word in its everyday sense, such as "stakes" read as bets, where CORE-6 means how much harm a mistake can do.

- **WRITE-9 Mark advice that may be skipped as a guideline.** A guideline is advice that is good to follow but may be skipped.
  - When breaking the advice can do harm, or when in doubt, write a rule instead.
  - Mark a guideline, for example with [guideline], and explain the mark once where the rules are introduced.

  Why: advice written as a rule gets failed for no reason, and a rule written as advice gets skipped.

- **WRITE-10 A skill's description is written for routing.** It is the only text an agent reads before it picks a skill, so its sentences may be long and packed with keywords, against the habits of WRITE-4. SKILL-2 says what it holds; this rule says how to write it.
  - Put the key use case first, in the words a user or an agent would say, not in the skill's own terms.
  - When the skill usually works in certain folders or on certain files, name them.
  - Keep it to a few hundred characters. Go longer only when more keywords route better, and never past the shortest limit of the Harnesses the skill targets (SKILL-9), today 1,024 characters ([checked-facts.md](checked-facts.md)).
  - A skill with many cases names its kinds of work, not every case; its SKILL.md routes the rest. Put what routing depends on most first and the exclusions last. When the limit forces a choice, keep the cases an agent would miss, and drop those it would match anyway.
  - Keep exclusions narrow, so that they give no excuse to skip a real case.

  Why: a Harness cuts a long description from the end and drops descriptions when the skill listing overflows, so what comes last is lost first, and a description in the skill's own terms misses the words of the request.

- **WRITE-11 Split a long file that has no reason to stay whole.** [guideline] A file of more than about 2,000 words (`wc -w`) is a signal to look at it. The number is an estimate, not a limit.
  - Leave it whole when its usual reader needs all or most of it, because a split then saves little context.
  - Otherwise split it: each part becomes a file behind its own Read-When Line.

  Why: every reader of a file pays for all of it, also for the part that it does not need.

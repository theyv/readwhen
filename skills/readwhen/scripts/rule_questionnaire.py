#!/usr/bin/env python3
"""Write the empty rule questionnaire of this skill, and check a filled one.

The rule list is every rule head of the skill: a line `- **<ID> <title>**`. The files are read
in this order, each top to bottom: references/knowledge/core-rules.md (so CORE comes first),
SKILL.md, then the other references/knowledge/*.md in name order. Fenced code is skipped. Text
after `[EXAMPLE]`, to the end of its line, is not read. Both commands read the list the same
way, so a questionnaire cannot drift from the rules.

A rule whose head line goes on with `[guideline]` is a guideline: `new` shows the mark in its
row, and `check` refuses the verdict fail and the severity blocking for it. A proposal marked
blocking in its heading needs a linked row that is no guideline and is fail or partial with
the severity blocking. A finding against a guideline is partial with the severity
minor or major. `[guideline ??]` is no mark.

A proposal to restore an old instruction has `restore` in place of a severity and needs no row.

`new` also counts the words of each Markdown file in --files, as `wc -w` does, and lists the
files over 2,000 words, each with room for an answer. The number is a signal, not a limit.
`check` wants an answer for each listed file.

Commands:
  new     Print the empty questionnaire: a header (files, base, mode, long files), a summary
          line, one table row per rule, an entry per long file, and room for the proposal
          sections.
  check   Check a filled questionnaire against the rule list. Exit 0 only when it is complete.

Default path:
  rule_questionnaire.py new --files SKILL.md references/ --base main -o questionnaire.md
  rule_questionnaire.py check questionnaire.md

An agent that may not write files leaves out -o, prints the questionnaire and pipes the
filled one back:
  rule_questionnaire.py new --files SKILL.md --base main --mode report
  rule_questionnaire.py check - < filled.md

Run `rule_questionnaire.py <command> --help` for the details of one command.

The questionnaire starts at its `# Rule questionnaire` heading, and a top-level `## Notes`
heading ends it: `check` reads nothing before the first or after the second.

Exit codes: 0 done (check: the questionnaire is complete); 1 check: the questionnaire is
incomplete, each problem named by its line and its row, proposal or header field; 2 a usage
error, an unreadable or unwritable file, or rule files without a usable rule list.
"""
import argparse
import re
import sys
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
KNOWLEDGE = Path("references") / "knowledge"
FIRST_RULE_FILE = "core-rules.md"
TITLE = "# Rule questionnaire"
RULE_HEAD_RE = re.compile(r"^- \*\*([A-Z][A-Z0-9]*-\d+) (.+?)\*\*")
EXAMPLE_MARK = "[EXAMPLE]"
GUIDELINE_MARK = "[guideline]"
FENCE_RE = re.compile(r"^\s*(`{3,}|~{3,})")
# One proposal number syntax for headings and table cells: ASCII digits. In a heading the
# whole number is followed by a colon, a space or the line end, so `Proposal 2.5` is not 2.
NUMBER = r"[0-9]+"
NUMBER_RE = re.compile(NUMBER)
NOTES_HEAD_RE = re.compile(r"^##\s+Notes\s*$", re.IGNORECASE)
BLOCKING_RE = re.compile(r"\bblocking\b", re.IGNORECASE)
HEADING_SEPARATOR = "\u00b7"
PROPOSAL_HEAD_RE = re.compile(rf"^#{{2,6}}\s+Proposal\s+({NUMBER})(?=:|\s|$)", re.IGNORECASE)
PROPOSAL_LIKE_RE = re.compile(r"^#{2,6}\s+Proposal(?![A-Za-z])", re.IGNORECASE)
HEADING_RE = re.compile(r"^#{1,6}\s")
LONG_FIELD = "Long files"
HEADER_FIELDS = ("Files", "Base", "Mode", LONG_FIELD)
LONG_HEADING = "## Long files"
LENGTH_SIGNAL = 2000
# A listed path: in backticks, so a comma or a colon in it does not end it.
LISTED_PATH_RE = re.compile(r"`([^`]+)`")
LISTED_PATHS_RE = re.compile(r"`[^`]+`(\s*,\s*`[^`]+`)*")
LONG_ENTRY_RE = re.compile(r"^\s*[-*]\s+`([^`]+)`[^:]*:(.*)$")
INDENTED_RE = re.compile(r"^(    |\t)")
EXCERPT_LABEL_RE = re.compile(r"^(Before|After):\s*$")
PROPOSALS_HEADING = "## Proposals"
MODES = ("auto", "interactive", "report")
VERDICTS = ("pass", "partial", "fail", "n/a")
APPLICABLE = ("pass", "partial", "fail")
SEVERITIES = ("blocking", "major", "minor")
GUIDELINE_VERDICTS = tuple(verdict for verdict in VERDICTS if verdict != "fail")
GUIDELINE_SEVERITIES = tuple(severity for severity in SEVERITIES if severity != "blocking")
COLUMNS = ("Rule", "Verdict", "Severity", "Evidence", "Proposal")


class UsageError(Exception):
    """A problem of the command, a file or the rule list, not of an answer; exit code 2."""


def rule_files(skill_dir):
    """core-rules.md first, then SKILL.md, then the other knowledge files in name order."""
    files = [skill_dir / "SKILL.md"]
    knowledge = skill_dir / KNOWLEDGE
    if probe(knowledge, Path.is_dir):
        found = probe(knowledge, lambda folder: sorted(folder.glob("*.md")))
        first = [path for path in found if path.name == FIRST_RULE_FILE]
        files = first + files + [path for path in found if path not in first]
    return files


def rule_text(line):
    """The line up to `[EXAMPLE]`: the example is no part of a rule head or of its text."""
    return line.split(EXAMPLE_MARK, 1)[0]


def is_guideline(text_after_head):
    """True when `[guideline]` is the first text after the head."""
    return text_after_head.lstrip().startswith(GUIDELINE_MARK)


def unfenced_lines(text):
    """Yield (line_no, line) for every line outside fenced code."""
    fence = None
    for number, line in enumerate(text.splitlines(), 1):
        match = FENCE_RE.match(line)
        if fence:
            if match and match.group(1)[0] == fence[0] and len(match.group(1)) >= len(fence):
                fence = None
            continue
        if match:
            fence = match.group(1)
            continue
        yield number, line


def probe(path, test):
    """Run a path test such as Path.is_file; turn an OSError into a UsageError."""
    try:
        return test(path)
    except OSError as error:
        raise UsageError(f"cannot access {path}: {error.strerror or error}; the file and every "
                         "folder above it must be open to this user") from None


def read_rules(skill_dir):
    """Return [(rule_id, title, guideline)] in file order; raise UsageError on a broken rule
    list."""
    skill_md = skill_dir / "SKILL.md"
    if not probe(skill_md, Path.is_file):
        raise UsageError(f"no SKILL.md in {skill_dir}: --skill-dir takes the folder of a skill")
    rules, seen = [], {}
    for path in rule_files(skill_dir):
        name = path.relative_to(skill_dir)
        for number, line in unfenced_lines(read_file(path)):
            line = rule_text(line)
            match = RULE_HEAD_RE.match(line)
            if not match:
                continue
            rule_id, title = match.group(1), match.group(2).rstrip(".:").strip()
            where = f"{name}:{number}"
            if rule_id in seen:
                raise UsageError(
                    f"rule {rule_id} has two heads, {seen[rule_id]} and {where}: the rule "
                    "files of the skill are broken, and no questionnaire can use them"
                )
            seen[rule_id] = where
            rules.append((rule_id, title, is_guideline(line[match.end():])))
    if not rules:
        raise UsageError(
            f"no rule head `- **<ID> <title>**` in {skill_dir}: --skill-dir takes the folder "
            "of a skill with rules"
        )
    return rules


def is_markdown(path):
    return path.suffix.lower() == ".md"


def markdown_files(name):
    """The Markdown files of one --files value: the file itself, or those in the folder."""
    path = Path(name)
    if path.is_dir():
        return [found for found in sorted(path.rglob("*"))
                if is_markdown(found) and found.is_file()]
    return [path] if is_markdown(path) else []


def long_files(names):
    """Return ([(path, words)], [path]): the Markdown files over LENGTH_SIGNAL words, each once,
    and the paths that could not be counted, such as a deleted file. Words are counted in the
    bytes, as `wc -w` does, so a file that is not UTF-8 counts too."""
    found, uncounted, seen = [], [], set()
    for name in names:
        try:
            paths = markdown_files(name)
        except OSError:
            uncounted.append(name)
            continue
        for path in paths:
            try:
                real, words = path.resolve(), len(path.read_bytes().split())
            except OSError:
                uncounted.append(str(path))
                continue
            if words > LENGTH_SIGNAL and real not in seen:
                seen.add(real)
                found.append((str(path), words))
    return found, uncounted


def summary_line(counts, proposals):
    parts = " · ".join(f"{verdict} {counts.get(verdict, 0)}" for verdict in VERDICTS)
    return f"Summary: {parts} · proposals {proposals}"


def cell(text):
    return text.replace("|", "\\|")


def render_long_files(long):
    """The section with one entry per long file; nothing when there is none."""
    if not long:
        return []
    return [
        "",
        LONG_HEADING,
        "",
        f"<!-- Files over {LENGTH_SIGNAL:,} words: a signal, not a limit. Answer after each"
        " colon: the number",
        "     of the proposal that splits the file, or one sentence why it stays whole. -->",
        "",
        *(f"- `{path}` ({words} words):" for path, words in long),
    ]


def render_empty(rules, files, base, mode, long):
    lines = [
        TITLE,
        "",
        f"Files: {', '.join(files)}",
        f"Base: {base or 'none'}",
        f"Mode: {mode}",
        f"{LONG_FIELD}: {', '.join(f'`{path}`' for path, _ in long) or 'none'}",
        "",
        summary_line({}, 0),
        "",
        "<!-- One row per rule. Verdict: " + ", ".join(VERDICTS)
        + ". Severity: " + ", ".join(SEVERITIES) + ", for each fail and partial.",
        f"     A rule marked {GUIDELINE_MARK} cannot fail or be blocking: write pass, partial or"
        " n/a;",
        "     a finding against it is partial with severity minor or major.",
        "     Evidence: file:line; for n/a, the reason. Proposal: the number of its section"
        " below; several numbers are separated by commas. -->",
        "",
        "| " + " | ".join(COLUMNS) + " |",
        "|" + "---|" * len(COLUMNS),
    ]
    for rule_id, title, guideline in rules:
        mark = f" {GUIDELINE_MARK}" if guideline else ""
        lines.append(f"| {rule_id}{mark} {cell(title)} |  |  |  |  |")
    lines += render_long_files(long)
    lines += [
        "",
        PROPOSALS_HEADING,
        "",
        "<!-- One section per proposal, numbered from 1:",
        "",
        "### Proposal 1: <file:line> · <rule ID> · <severity>",
        "",
        "Why: one line.",
        "",
        "Before:",
        "",
        "    the exact text now",
        "",
        "After:",
        "",
        "    the exact text proposed",
        "",
        "A proposal to restore an old instruction has no severity, and no row cites it:",
        "",
        "### Proposal 2: <file:line> · <the old instruction> · restore",
        "",
        "A proposal that cannot be applied together with proposal N says \"instead of N\". -->",
        "",
    ]
    return "\n".join(lines)


def title_line(text):
    """The number of the first line that is the title of a questionnaire, or None."""
    return next((number for number, line in enumerate(text.splitlines(), 1)
                 if line.rstrip() == TITLE), None)


def questionnaire_lines(text, first_line):
    """Yield (line_no, line, literal) for every line from first_line on that is outside fenced
    code and HTML comments. What stands before first_line, an open fence included, changes
    nothing.

    `literal` is True for an excerpt line; such a line counts only as excerpt content.

    An excerpt is an indented block (four spaces or a tab) after a blank line or after a
    `Before:` or `After:` label. It is literal text: a fence, a comment marker or a heading in
    it changes nothing. Excerpts are recognised before fences and comments, so an excerpt that
    quotes `<!--` or a fence cannot hide the proposals after it.
    """
    fence, in_comment, literal_may_start, in_literal = None, False, True, False
    for number, line in enumerate(text.splitlines()[first_line - 1:], first_line):
        if in_comment:
            end = line.find("-->")
            if end < 0:
                continue
            in_comment, line = False, line[end + 3:]
        elif fence:
            match = FENCE_RE.match(line)
            if match and match.group(1)[0] == fence[0] and len(match.group(1)) >= len(fence):
                fence = None
            continue
        elif INDENTED_RE.match(line) and (literal_may_start or in_literal):
            in_literal = True
            yield number, line, True
            continue
        blank = not line.strip()
        if blank:
            literal_may_start = True
            continue
        in_literal = False
        line = re.sub(r"<!--.*?-->", "", line)
        opened = line.find("<!--")
        if opened >= 0:
            in_comment, line = True, line[:opened]
        match = FENCE_RE.match(line)
        if match:
            fence = match.group(1)
            literal_may_start = False
            continue
        literal_may_start = bool(EXCERPT_LABEL_RE.match(line.strip()))
        if line.strip():
            yield number, line, False


def split_row(line):
    cells = re.split(r"(?<!\\)\|", line.strip())
    if cells and cells[0] == "":
        cells = cells[1:]
    if cells and cells[-1] == "":
        cells = cells[:-1]
    return [c.strip().replace("\\|", "|") for c in cells]


class Section:
    """One `### Proposal N` section and the fields found in it.

    `number` is None for a heading that starts `Proposal` without a whole number after it.
    `excerpt` is the label (`Before` or `After`) whose excerpt the next indented lines are;
    `content` is True once an excerpt has a non-blank line.
    """

    def __init__(self, number, line_no, heading=""):
        self.number, self.line_no, self.heading = number, line_no, heading
        self.why = self.before = self.after = self.content = False
        self.excerpt = None

    def is_blocking(self):
        """True when the last `·` part of the heading, its severity, says blocking."""
        _, separator, severity = self.heading.rpartition(HEADING_SEPARATOR)
        return bool(separator) and bool(BLOCKING_RE.search(severity))

    def missing(self):
        return [name for name, present in
                (("`Why: <reason>`", self.why), ("`Before:`", self.before),
                 ("`After:`", self.after)) if not present]


def parse(text, first_line):
    """Return (header {field: value}, table rows [(line_no, cells)], summary (line_no, text)
    or None, long files {path: is answered}, proposal sections [Section]).
    Reading starts at first_line and stops at a top-level `## Notes` heading outside literal
    excerpts."""
    header, rows, summary, answers, sections = {}, [], None, {}, []
    table_seen, in_table, section = False, False, None
    in_long_files, long_file = False, None
    # The header field that may go on over more lines: (name, number of its last line). Only
    # `Long files:` may be wrapped; it ends at a field, a blank line or the end of the header.
    open_field = None
    for number, line, literal in questionnaire_lines(text, first_line):
        stripped = line.strip()
        if HEADING_RE.match(line):
            in_long_files, long_file = stripped == LONG_HEADING, None
        elif in_long_files:
            # An answer may go on, or start, on the lines below its entry.
            entry = LONG_ENTRY_RE.match(line)
            if entry:
                long_file = entry.group(1)
            if long_file:
                answer = entry.group(2) if entry else line
                answers[long_file] = answers.get(long_file, False) or bool(re.search(r"\w", answer))
        if literal:
            if section and section.excerpt and stripped:
                section.content = True
            continue
        if not rows and not table_seen:
            for field in HEADER_FIELDS:
                match = re.match(rf"{field}:\s*(.*)$", stripped)
                if match and field not in header:
                    header[field] = match.group(1).strip()
                    open_field = (field, number) if field == LONG_FIELD else None
                    break
            else:
                ends = stripped.startswith(("Summary:", "|", "#"))
                if open_field and open_field[1] == number - 1 and not ends:
                    field = open_field[0]
                    header[field] = f"{header[field]} {stripped}".strip()
                    open_field = (field, number)
                else:
                    open_field = None
        if stripped.startswith("Summary:") and summary is None:
            summary = (number, stripped)
        if NOTES_HEAD_RE.match(line):
            break
        if HEADING_RE.match(line):
            heading = PROPOSAL_HEAD_RE.match(line)
            if heading:
                section = Section(int(heading.group(1)), number, stripped)
            elif PROPOSAL_LIKE_RE.match(line):
                section = Section(None, number, stripped)
            else:
                section = None
            if section:
                sections.append(section)
        elif section:
            section.excerpt = None
            if re.match(r"Why:\s*\S", stripped):
                section.why = True
            elif re.fullmatch(r"Before:", stripped):
                section.before = section.excerpt = True
            elif re.fullmatch(r"After:", stripped):
                section.after = section.excerpt = True
        if line.lstrip().startswith("|") and not table_seen:
            in_table = True
            cells = split_row(line)
            is_header = cells and cells[0].lower() == "rule"
            is_separator = all(re.fullmatch(r":?-+:?", c) for c in cells if c)
            if not (is_header or is_separator):
                rows.append((number, cells))
        elif in_table:
            in_table, table_seen = False, True
    return header, rows, summary, answers, sections


def check_long_files(listed, answers):
    """Return the problems of the long files that the header lists, against {path: is answered}."""
    if listed and listed != "none" and not LISTED_PATHS_RE.fullmatch(listed):
        return [f"header: `{LONG_FIELD}: {listed}` is not a list of paths in backticks, separated "
                "by commas; copy the line from the empty questionnaire"]
    paths, problems = LISTED_PATH_RE.findall(listed), []
    for path in paths:
        if path not in answers:
            problems.append(f"long file {path}: no entry under `{LONG_HEADING}`; write "
                            f"`- `{path}`: <answer>`")
        elif not answers[path]:
            problems.append(f"long file {path}: no answer; write the number of the proposal that "
                            "splits it, or one sentence why it stays whole")
    return problems


def check_sections(sections):
    """Return (problems, {number: Section}) for the proposal sections."""
    problems, by_number = [], {}
    for section in sections:
        if section.number is None:
            problems.append(f"line {section.line_no}: heading '{section.heading}' has no whole "
                            "proposal number; write `### Proposal N:` with N in digits 0-9 "
                            "and nothing but a colon or a space after it")
            continue
        where = f"line {section.line_no}, proposal {section.number}"
        if section.number in by_number:
            problems.append(f"{where}: second section with this number, first on line "
                            f"{by_number[section.number].line_no}; give each proposal its "
                            "own number")
            continue
        by_number[section.number] = section
        missing = section.missing()
        if missing:
            problems.append(f"{where}: no {', '.join(missing)}; write each field, with the "
                            "exact text indented under Before and After (empty for an "
                            "insertion or a deletion)")
        elif not section.content:
            problems.append(f"{where}: Before and After are both empty; indent the exact text "
                            "now under Before, the proposed text under After, or both")
    return problems, by_number


def blocking_basis(rows_of):
    """True when a linked row, (rule ID, is guideline, verdict, severity), allows a blocking
    proposal: a row that is no guideline, is fail or partial, and has the severity blocking."""
    return any(not guideline and verdict in ("fail", "partial") and severity == "blocking"
               for _, guideline, verdict, severity in rows_of)


def check(text, rules):
    """Return the list of problems; empty when the questionnaire is complete."""
    known = {rule_id for rule_id, _, _ in rules}
    guidelines = {rule_id for rule_id, _, guideline in rules if guideline}
    first_line = title_line(text)
    if first_line is None:
        return [f"no `{TITLE}` heading: the questionnaire starts at it; copy the line from the "
                "empty questionnaire to the line above the header"]
    header, rows, summary, answers, sections = parse(text, first_line)
    problems, row_line, counts, linked = [], {}, {}, {}
    if not rows:
        return ["no questionnaire table: `rule_questionnaire.py new` prints one"]
    for field in HEADER_FIELDS:
        if not header.get(field):
            problems.append(f"header: no `{field}:` line with a value above the table; copy "
                            "it from the empty questionnaire (`Base: none` when there is no "
                            "base)")
    problems += check_long_files(header.get(LONG_FIELD, ""), answers)
    section_problems, sections = check_sections(sections)
    for number, cells in rows:
        cells += [""] * (len(COLUMNS) - len(cells))
        rule_cell, verdict, severity, evidence, proposal = cells[: len(COLUMNS)]
        rule_id = rule_cell.split()[0] if rule_cell else ""
        where = f"line {number}, row {rule_id or '(no rule)'}"
        if rule_id not in known:
            problems.append(f"{where}: unknown rule ID; use the IDs of the empty questionnaire")
            continue
        if rule_id in row_line:
            problems.append(
                f"{where}: duplicate row, first on line {row_line[rule_id]}; keep one row"
            )
            continue
        row_line[rule_id] = number
        verdict, severity = verdict.lower(), severity.lower()
        guideline = rule_id in guidelines
        verdicts = GUIDELINE_VERDICTS if guideline else VERDICTS
        severities = GUIDELINE_SEVERITIES if guideline else SEVERITIES
        numbers = [p.strip().lstrip("#") for p in proposal.split(",") if p.strip()]
        for value in numbers:
            if NUMBER_RE.fullmatch(value):
                linked.setdefault(int(value), []).append((rule_id, guideline, verdict, severity))
        if guideline and severity == "blocking":
            if verdict in ("pass", "n/a"):
                problems.append(f"{where}: a guideline is never blocking, and a {verdict} row "
                                "has no severity; clear Severity")
            else:
                problems.append(f"{where}: a guideline is never blocking; write "
                                "minor or major in Severity")
        if not verdict:
            problems.append(f"{where}: no verdict; write one of {', '.join(verdicts)}")
            continue
        if verdict not in VERDICTS:
            problems.append(f"{where}: verdict '{verdict}'; write one of {', '.join(verdicts)}")
            continue
        if guideline and verdict == "fail":
            problems.append(f"{where}: a guideline cannot fail; write pass, partial or n/a (a "
                            "finding against it is partial with severity minor or major, and "
                            "a proposal)")
            continue
        counts[verdict] = counts.get(verdict, 0) + 1
        if verdict == "n/a" and not evidence:
            problems.append(f"{where}: n/a without a reason; write the reason in Evidence")
        if verdict in APPLICABLE and not evidence:
            problems.append(f"{where}: {verdict} without evidence; write file:line in Evidence")
        if severity and severity not in SEVERITIES:
            problems.append(
                f"{where}: severity '{severity}'; write one of {', '.join(severities)}"
            )
        if verdict in ("fail", "partial") and not severity:
            problems.append(f"{where}: {verdict} without a severity; write one of "
                            f"{', '.join(severities)}")
        if verdict in ("fail", "partial") and not numbers:
            problems.append(f"{where}: {verdict} without a proposal number; write the "
                            "proposal and put its number in Proposal")
        for value in numbers:
            if not NUMBER_RE.fullmatch(value):
                problems.append(f"{where}: proposal '{value}' is not a number; write digits "
                                "0-9, several separated by commas")
            elif int(value) not in sections:
                problems.append(f"{where}: proposal {value} has no section "
                                f"`### Proposal {value}` under {PROPOSALS_HEADING}; write it")
    for number, section in sections.items():
        if section.is_blocking() and not blocking_basis(linked.get(number, [])):
            rows_of = linked.get(number, [])
            names = (", ".join(f"{rule_id} ({'guideline, ' if guideline else ''}"
                               f"{verdict or 'no verdict'}, {severity or 'no severity'})"
                               for rule_id, guideline, verdict, severity in rows_of)
                     or "no row cites it")
            problems.append(f"line {section.line_no}, proposal {number}: severity blocking, but "
                            "no row that cites it is a non-guideline fail or partial rated "
                            f"blocking ({names}); write minor or major in the heading, or "
                            "rate a cited row that is not a guideline blocking")
    for rule_id, _, _ in rules:
        if rule_id not in row_line:
            problems.append(f"missing row {rule_id}: add it with a verdict")
    problems += section_problems
    expected = summary_line(counts, len(sections))
    if not problems and (summary is None or summary[1] != expected):
        where = f"line {summary[0]}" if summary else "the summary line"
        problems.append(f"{where}: counts do not match the table; write `{expected}`")
    return problems


def read_file(path):
    try:
        return path.read_text(encoding="utf-8-sig")
    except UnicodeDecodeError as error:
        raise UsageError(f"{path} is not UTF-8 ({error.reason} at byte {error.start}); it must "
                         "be UTF-8 text") from None
    except OSError as error:
        raise UsageError(f"cannot read {path}: {error.strerror or error}; it must be a file that "
                         "this user can read") from None


def read_input(source):
    if source == "-":
        try:
            return sys.stdin.buffer.read().decode("utf-8-sig")
        except UnicodeDecodeError as error:
            raise UsageError(f"standard input is not UTF-8 ({error.reason} at byte "
                             f"{error.start}); it must be UTF-8 text") from None
        except OSError as error:
            raise UsageError(f"cannot read standard input: {error.strerror or error}; "
                             "`check` also takes a file") from None
    path = Path(source)
    if not probe(path, Path.is_file):
        raise UsageError(f"no file {source}: `check` takes the filled questionnaire, or - for "
                         "standard input")
    return read_file(path)


def write_file(path, text):
    """Write with the same guard as read_file; the write is the only access of -o."""
    try:
        path.write_text(text, encoding="utf-8")
    except OSError as error:
        raise UsageError(f"cannot write {path}: {error.strerror or error}; -o takes a "
                         "writable path, and without -o the text goes to standard output") from None


def build_parser():
    parser = argparse.ArgumentParser(
        prog="rule_questionnaire.py",
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--skill-dir", type=Path, default=SKILL_DIR,
        help="the skill whose rules to list (default: the skill this script belongs to)",
    )
    commands = parser.add_subparsers(dest="command", required=True, metavar="{new,check}")
    new = commands.add_parser(
        "new",
        help="print the empty questionnaire",
        description="Print the empty questionnaire for the given files, base and mode: one "
        "table row per rule of the skill, core-rules.md first, then SKILL.md, then the other "
        "knowledge files in name order. The row of a guideline shows the mark `[guideline]`. "
        "It counts the words of each Markdown file in --files and adds an entry for each file "
        "over 2,000 words; a path that it cannot count is named on standard error and changes "
        "nothing else. "
        "Without -o it goes to standard output, so an agent that may not write files can use "
        "it. Exit 0; 2 on a usage error or a broken rule list.",
    )
    new.add_argument("--files", nargs="+", required=True, metavar="PATH",
                     help="the audited files or folders, as the header lists them; a deleted or "
                     "renamed file, and a file that is not Markdown, may be named too")
    new.add_argument("--base", default="",
                     help="the old version: a git ref or a path (default: none)")
    new.add_argument("--mode", choices=MODES, default="auto", help="default: auto")
    new.add_argument("-o", "--output", type=Path, metavar="PATH",
                     help="write the questionnaire to PATH instead of standard output")
    chk = commands.add_parser(
        "check",
        help="check a filled questionnaire",
        description="Check a filled questionnaire against the rule list the `new` command "
        "uses. It skips the text before the `# Rule questionnaire` heading, and refuses a "
        "questionnaire without that heading. It also refuses a header without Files, Base, Mode or "
        "Long files; a long file of the header without an entry or an answer under "
        "`## Long files`; a missing, duplicate or unknown rule ID; a row without a "
        "verdict; a value outside the allowed verdicts or severities; a pass, partial or fail "
        "without evidence, and an n/a without a reason, in Evidence; a fail or partial without a "
        "severity or a proposal number; a proposal "
        "number without a `### Proposal N` section; a Proposal heading without a whole number; "
        "two sections with one number; a section without Why, Before or After, or with both "
        "excerpts empty; a summary line whose counts do not match the table; and, for a "
        "guideline row, the verdict fail and the severity blocking (write pass, partial or "
        "n/a; a finding against a guideline is partial with minor or major); and a proposal "
        "marked blocking in its heading (the last `·` part) unless a row that cites it is no "
        "guideline, is fail or partial, and has the severity blocking. A proposal to restore an "
        "old instruction, with `restore` as the last `·` part, needs no row. A top-level "
        "`## Notes` heading ends the check: it reads nothing after it, "
        "so a proposal under Notes does not count. Indented Before and After excerpts are "
        "literal text: fences, comment markers and headings in them do not count. Each "
        "message names the place and the valid value. Exit 0: complete, hand it over. "
        "Exit 1: incomplete, with one message per problem. Exit 2: a usage error, an unreadable "
        "file or a broken rule list.",
    )
    chk.add_argument("questionnaire", help="the filled questionnaire, or - for standard input")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        rules = read_rules(probe(args.skill_dir, Path.resolve))
        if args.command == "new":
            long, uncounted = long_files(args.files)
            text = render_empty(rules, args.files, args.base, args.mode, long)
            if uncounted:
                print(f"words not counted, not found or not readable: {', '.join(uncounted)} "
                      "(expected for a deleted or renamed file; otherwise the path is wrong)",
                      file=sys.stderr)
            if args.output:
                write_file(args.output, text)
                print(f"wrote {args.output} with {len(rules)} rules and {len(long)} long files. "
                      "Next: fill one row per rule and answer for each long file, then run "
                      f"`rule_questionnaire.py check {args.output}`.")
            else:
                sys.stdout.write(text)
            return 0
        problems = check(read_input(args.questionnaire), rules)
    except UsageError as error:
        print(f"rule_questionnaire.py: {error}", file=sys.stderr)
        return 2
    if problems:
        for problem in problems:
            print(problem, file=sys.stderr)
        print(f"incomplete: {len(problems)} problem(s), named above", file=sys.stderr)
        return 1
    print(f"complete: {len(rules)} rows. Next: hand the questionnaire over.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

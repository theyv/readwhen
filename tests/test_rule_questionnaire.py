"""Tests of skills/readwhen/scripts/rule_questionnaire.py, on fixture rule files."""
import contextlib
import importlib.util
import io
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "skills" / "readwhen" / "scripts" / "rule_questionnaire.py"
FIXTURES = Path(__file__).resolve().parent / "fixtures" / "rule-questionnaire"
SKILL = FIXTURES / "skill"
FILLED = (FIXTURES / "filled-complete.md").read_text(encoding="utf-8")
# core-rules.md first, then SKILL.md, then the other knowledge files in name order.
FIXTURE_ORDER = ["CORE-1", "CORE-2", "ROUTE-1", "ZED-2", "ZED-1", "ALPHA-1",
                 "MARK-1", "MARK-2", "MARK-3", "MARK-4"]
REAL_SKILL = ROOT / "skills" / "readwhen"
GUIDELINE_ROW = "| MARK-1 [guideline] A guideline | partial | major | c-marks.md:3 | 2 |"


def run(*args, stdin=None, skill=SKILL):
    return subprocess.run(
        [sys.executable, str(SCRIPT), "--skill-dir", str(skill), *args],
        input=stdin, capture_output=True, text=True,
    )


def load_script():
    spec = importlib.util.spec_from_file_location("rule_questionnaire", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def check_text(text):
    return run("check", "-", stdin=text)


def with_summary(text):
    """Write the summary line that matches the table: for tests that change a verdict."""
    script, verdicts = load_script(), {}
    for line in text.splitlines():
        if re.match(r"^\| [A-Z]+-\d+ ", line):
            verdict = script.split_row(line)[1]
            verdicts[verdict] = verdicts.get(verdict, 0) + 1
    summary = script.summary_line(verdicts, 2)
    return re.sub(r"^Summary:.*$", summary, text, flags=re.M)


def replace_once(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new)


class NewCommand(unittest.TestCase):
    def test_rows_in_file_order_core_rules_then_skill_md_then_knowledge(self):
        result = run("new", "--files", "SKILL.md", "references/", "--base", "main")
        self.assertEqual(result.returncode, 0, result.stderr)
        ids = re.findall(r"^\| ([A-Z]+-\d+) ", result.stdout, flags=re.M)
        self.assertEqual(ids, FIXTURE_ORDER)

    def test_guideline_row_shows_the_mark(self):
        out = run("new", "--files", "SKILL.md").stdout
        marked = re.findall(r"^\| ([A-Z]+-\d+) \[guideline\] ", out, flags=re.M)
        self.assertEqual(marked, ["MARK-1"])
        self.assertIn("| MARK-1 [guideline] A guideline |  |  |  |  |", out)

    def test_example_cannot_close_a_rule_head(self):
        # The closing `**` sits inside the example: the head is not complete before it.
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "SKILL.md").write_text(
                "- **DEMO-1 Unclosed head [EXAMPLE] sample text** after.\n"
                "- **DEMO-2 Closed head.** Text. [EXAMPLE] - **DEMO-3 Inside the example.**\n"
                "- **DEMO-4 Head** [guideline] Advice. [EXAMPLE] x\n")
            out = run("new", "--files", "x", skill=Path(tmp)).stdout
            rows = re.findall(r"^\| ([A-Z]+-\d+)( \[guideline\])? ", out, flags=re.M)
            self.assertEqual(rows, [("DEMO-2", ""), ("DEMO-4", " [guideline]")])

    def test_real_skill_marks_every_guideline_and_no_other_rule(self):
        files = sorted((REAL_SKILL / "references" / "knowledge").glob("*.md"))
        heads, marked = [], []
        for path in files:
            for line in path.read_text(encoding="utf-8").splitlines():
                match = re.match(r"- \*\*([A-Z][A-Z0-9]*-\d+) .+?\*\*(.*)", line)
                if match:
                    heads.append(match.group(1))
                    if match.group(2).lstrip().startswith("[guideline]"):
                        marked.append(match.group(1))
        out = subprocess.run([sys.executable, str(SCRIPT), "new", "--files", "x"],
                             capture_output=True, text=True).stdout
        rows = re.findall(r"^\| ([A-Z]+-\d+)( \[guideline\])? ", out, flags=re.M)
        self.assertEqual(sorted(rule_id for rule_id, _ in rows), sorted(heads))
        self.assertEqual(sorted(rule_id for rule_id, mark in rows if mark), sorted(marked))
        self.assertEqual(rows[0][0], "CORE-1")
        self.assertTrue(marked)

    def test_header_names_files_base_and_mode(self):
        out = run("new", "--files", "a.md", "b/", "--base", "v1", "--mode", "report").stdout
        self.assertIn("Files: a.md, b/", out)
        self.assertIn("Base: v1", out)
        self.assertIn("Mode: report", out)
        self.assertIn("Summary: pass 0", out)
        self.assertIn("## Proposals", out)

    def test_output_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "q.md"
            result = run("new", "--files", "SKILL.md", "-o", str(path))
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("check", result.stdout)
            self.assertEqual(path.read_text(encoding="utf-8"),
                             run("new", "--files", "SKILL.md").stdout)

    def test_empty_questionnaire_is_incomplete(self):
        empty = run("new", "--files", "SKILL.md").stdout
        result = check_text(empty)
        self.assertEqual(result.returncode, 1)
        self.assertIn("row CORE-1: no verdict", result.stderr)

    def test_duplicate_rule_head_in_rule_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "SKILL.md").write_text("- **A-1 One.** x\n- **A-1 Two.** y\n")
            result = run("new", "--files", "x", skill=Path(tmp))
            self.assertEqual(result.returncode, 2)
            self.assertIn("A-1 has two heads", result.stderr)

    def test_no_rule_heads(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "SKILL.md").write_text("# Nothing\n")
            self.assertEqual(run("new", "--files", "x", skill=Path(tmp)).returncode, 2)


class CheckCommand(unittest.TestCase):
    def assertRefused(self, text, *fragments):
        result = check_text(text)
        self.assertEqual(result.returncode, 1, result.stdout)
        for fragment in fragments:
            self.assertIn(fragment, result.stderr)
        return result

    def test_file_and_stdin_give_the_same_verdict(self):
        broken = replace_once(FILLED, "| CORE-1 First core rule | pass |", "| CORE-1 x |  |")
        for label, text, code in (("complete", FILLED, 0), ("broken", broken, 1)):
            with self.subTest(label), tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "q.md"
                path.write_text(text, encoding="utf-8")
                from_file, from_stdin = run("check", str(path)), check_text(text)
                for result in (from_file, from_stdin):
                    self.assertEqual(result.returncode, code, result.stderr)
                    self.assertEqual("complete:" in result.stdout, code == 0)
                self.assertEqual(from_file.stderr, from_stdin.stderr)

    def test_missing_duplicate_and_unknown_rule(self):
        core = "| CORE-1 First core rule | pass |  | SKILL.md:8 |  |\n"
        alpha = "| ALPHA-1 A title with a \\| pipe | pass |  | b-skills.md:3 |  |\n"
        for old, new, problem in (
                (alpha, "", "missing row ALPHA-1"),
                (core, core + core, "row CORE-1: duplicate row"),
                (core, core + "| OTHER-1 Outside | pass |  | x:1 |  |\n",
                 "row OTHER-1: unknown rule ID")):
            with self.subTest(problem):
                self.assertRefused(replace_once(FILLED, old, new), problem)

    def test_row_without_a_valid_verdict_or_a_reason(self):
        core = "| CORE-1 First core rule | pass |"
        for old, new, problem in (
                (core, "| CORE-1 First core rule |  |", "line 12, row CORE-1: no verdict"),
                (core, "| CORE-1 First core rule | ok |",
                 "row CORE-1: verdict 'ok'; write one of pass, partial, fail, n/a"),
                ("| n/a |  | no workflow in the change |", "| n/a |  |  |",
                 "row ZED-1: n/a without a reason")):
            with self.subTest(problem):
                self.assertRefused(replace_once(FILLED, old, new), problem)

    def test_finding_without_a_valid_severity(self):
        for old, new, problem in (
                ("| fail | major |", "| fail |  |",
                 "row CORE-2: fail without a severity; write one of blocking, major, minor"),
                ("| partial | minor |", "| partial |  |",
                 "row ZED-2: partial without a severity"),
                ("| fail | major |", "| fail | high |", "row CORE-2: severity 'high'")):
            with self.subTest(problem):
                self.assertRefused(replace_once(FILLED, old, new), problem)

    def test_finding_without_a_proposal_number(self):
        for old, new, problem in (
                ("| SKILL.md:9 | 1 |", "| SKILL.md:9 |  |",
                 "row CORE-2: fail without a proposal number"),
                ("| a-writing.md:3 | 1, 2 |", "| a-writing.md:3 |  |",
                 "row ZED-2: partial without a proposal number")):
            with self.subTest(problem):
                self.assertRefused(replace_once(FILLED, old, new), problem)

    def test_proposal_number_without_a_section(self):
        for label, new in (("other heading", "### Notes: a-writing.md:3"),
                           ("inside a comment", "<!-- ### Proposal 2: -->")):
            with self.subTest(label):
                text = replace_once(FILLED, "### Proposal 2: a-writing.md:3", new)
                self.assertRefused(text, "row ZED-2: proposal 2 has no section")

    def test_proposal_that_is_not_a_number(self):
        for value in ("one", "1.5", "\u00b9"):
            with self.subTest(value=value):
                text = replace_once(FILLED, "| SKILL.md:9 | 1 |", f"| SKILL.md:9 | {value} |")
                result = self.assertRefused(text, f"row CORE-2: proposal '{value}' is not a number")
                self.assertNotIn("Traceback", result.stderr)

    def test_summary_that_does_not_match(self):
        text = replace_once(FILLED, "Summary: pass 5", "Summary: pass 7")
        self.assertRefused(text, "counts do not match",
                           "`Summary: pass 5 · partial 2 · fail 1 · n/a 2 · proposals 2`")

    def test_no_table(self):
        self.assertRefused("# Rule questionnaire\n", "no questionnaire table")

    def test_missing_summary(self):
        summary = "Summary: pass 5 \u00b7 partial 2 \u00b7 fail 1 \u00b7 n/a 2 \u00b7 proposals 2"
        self.assertRefused(replace_once(FILLED, summary + "\n", ""), f"write `{summary}`")

    # Guidelines never fail and are never blocking.
    def test_fail_or_blocking_on_a_guideline_is_refused(self):
        for cells, problem, advice in (
                ("| fail | minor |", "a guideline cannot fail", "write pass, partial or n/a"),
                ("| partial | blocking |", "a guideline is never blocking",
                 "write minor or major")):
            with self.subTest(cells=cells):
                text = replace_once(FILLED, GUIDELINE_ROW,
                                    GUIDELINE_ROW.replace("| partial | major |", cells))
                result = self.assertRefused(text, f"row MARK-1: {problem}", advice, "minor or major")
                if "fail" in cells:
                    self.assertNotIn("blocking", result.stderr)

    def test_guideline_accepts_every_other_verdict_and_severity(self):
        for cells in ("| partial | minor | c-marks.md:3 | 2 |",
                      "| partial | major | c-marks.md:3 | 2 |",
                      "| pass |  | c-marks.md:3 |  |",
                      "| n/a |  | no advice in the change |  |"):
            with self.subTest(cells=cells):
                text = replace_once(FILLED, GUIDELINE_ROW, f"| MARK-1 [guideline] A guideline {cells}")
                result = check_text(with_summary(text))
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_non_guideline_rows_still_accept_fail_and_blocking(self):
        text = replace_once(FILLED, "| fail | major |", "| fail | blocking |")
        result = check_text(text)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_guideline_row_without_the_mark_is_matched_by_its_id(self):
        text = replace_once(FILLED, GUIDELINE_ROW,
                            "| MARK-1 | fail | minor | c-marks.md:3 | 2 |")
        self.assertRefused(text, "row MARK-1: a guideline cannot fail")

    def test_mark_in_a_row_does_not_make_a_guideline(self):
        # The rule list decides, not the row: a mark typed into the row of CORE-2 changes nothing.
        text = replace_once(FILLED, "| CORE-2 Second core rule |", "| CORE-2 [guideline] Second core rule |")
        result = check_text(text)
        self.assertEqual(result.returncode, 0, result.stderr)

    # A guideline is never blocking, also as the only basis of a proposal.
    def guideline_proposal(self, heading_severity, row_severity="major"):
        """FILLED with MARK-1 as the only row of a new proposal 3."""
        text = replace_once(FILLED, GUIDELINE_ROW, GUIDELINE_ROW.replace(
            "| major | c-marks.md:3 | 2 |", f"| {row_severity} | c-marks.md:3 | 3 |"))
        text += (f"\n### Proposal 3: c-marks.md:3 \u00b7 MARK-1 \u00b7 {heading_severity}\n\n"
                 "Why: advice.\n\nBefore:\n\n    old\n\nAfter:\n\n    new\n")
        return text.replace("proposals 2", "proposals 3")

    def test_proposal_of_only_a_guideline_is_never_blocking(self):
        for severity in ("blocking", "Blocking"):
            with self.subTest(severity=severity):
                result = self.assertRefused(
                    self.guideline_proposal(severity), "proposal 3: severity blocking",
                    "MARK-1 (guideline, partial, major)", "write minor or major in the heading")
                self.assertEqual(result.stderr.count("proposal 3"), 1)
        for severity in ("major", "minor"):
            with self.subTest(severity=severity):
                result = check_text(self.guideline_proposal(severity))
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_blocking_proposal_with_a_blocking_finding_is_accepted(self):
        # Proposal 2 is cited by ZED-2 (not a guideline) and by MARK-1 (a guideline).
        text = replace_once(FILLED, "ZED-2 \u00b7 minor", "ZED-2 \u00b7 blocking")
        for verdict in ("partial", "fail"):
            with self.subTest(verdict=verdict):
                result = check_text(with_summary(replace_once(
                    text, "| ZED-2 Listed before ZED-1 | partial | minor |",
                    f"| ZED-2 Listed before ZED-1 | {verdict} | blocking |")))
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_blocking_proposal_without_a_blocking_finding_is_refused(self):
        mixed = replace_once(FILLED, "ZED-2 \u00b7 minor", "ZED-2 \u00b7 blocking")
        uncited = FILLED + ("\n### Proposal 3: c-marks.md:3 \u00b7 none \u00b7 blocking\n\n"
                            "Why: advice.\n\nBefore:\n\n    old\n\nAfter:\n\n    new\n")
        # A pass row with the severity blocking is no finding.
        passing = replace_once(mixed, "| ZED-2 Listed before ZED-1 | partial | minor |",
                               "| ZED-2 Listed before ZED-1 | pass | blocking |")
        for label, text, fragments in (
                ("only minor and guideline rows", mixed,
                 ("proposal 2: severity blocking", "ZED-2 (partial, minor)",
                  "MARK-1 (guideline, partial, major)", "write minor or major in the heading")),
                ("no row", uncited, ("proposal 3: severity blocking", "no row cites it")),
                ("pass row", passing, ("proposal 2: severity blocking",))):
            with self.subTest(label):
                self.assertRefused(text, *fragments)

    def test_blocking_word_outside_the_severity_part_of_the_heading_is_no_severity(self):
        text = replace_once(FILLED, "### Proposal 2: a-writing.md:3 \u00b7 ZED-2 \u00b7 minor",
                            "### Proposal 2: blocking.md:3 \u00b7 ZED-2 \u00b7 minor")
        text = replace_once(text, "| ZED-2 Listed before ZED-1 | partial | minor | a-writing.md:3 | 1, 2 |",
                            "| ZED-2 Listed before ZED-1 | partial | minor | a-writing.md:3 | 1 |")
        result = check_text(with_summary(text))
        self.assertEqual(result.returncode, 0, result.stderr)

    # A restore has no severity and no row; its text may name one, also `blocking`.
    def test_restore_proposal_without_a_severity_and_a_row_is_accepted(self):
        text = FILLED + ("\n### Proposal 3: a.md:4 \u00b7 a blocking finding stays open \u00b7 "
                         "restore\n\nWhy: the condition is gone, and the goal does not cover it."
                         "\n\nBefore:\n\n    new\n\nAfter:\n\n    old\n")
        result = check_text(text.replace("proposals 2", "proposals 3"))
        self.assertEqual(result.returncode, 0, result.stderr)

    # Diagnostics list only the values the next check accepts for that row.
    def test_guideline_diagnostics_offer_no_fail_and_no_blocking(self):
        cases = {
            "| partial |  | c-marks.md:3 | 2 |": "partial without a severity; write one of major, minor",
            "| nope | minor | c-marks.md:3 | 2 |": "verdict 'nope'; write one of pass, partial, n/a",
            "|  | minor | c-marks.md:3 | 2 |": "no verdict; write one of pass, partial, n/a",
            "| partial | huge | c-marks.md:3 | 2 |": "severity 'huge'; write one of major, minor",
        }
        for cells, message in cases.items():
            with self.subTest(cells=cells):
                text = replace_once(FILLED, GUIDELINE_ROW, f"| MARK-1 [guideline] A guideline {cells}")
                result = self.assertRefused(text, f"row MARK-1: {message}")
                self.assertNotRegex(result.stderr, r"MARK-1: [^\n]*(fail|blocking)(?!, major)")

    def test_blocking_on_a_guideline_pass_or_na_tells_to_clear_the_severity(self):
        for cells in ("| pass | blocking | c-marks.md:3 |  |", "| n/a | blocking | no advice here |  |"):
            with self.subTest(cells=cells):
                text = replace_once(FILLED, GUIDELINE_ROW, f"| MARK-1 [guideline] A guideline {cells}")
                result = self.assertRefused(text, "row MARK-1: a guideline is never blocking",
                                            "clear Severity")
                self.assertNotIn("minor or major", result.stderr)
                self.assertNotIn("write minor", result.stderr)

    # Reading stops at the top-level `## Notes` heading.
    def test_proposal_like_heading_in_notes_neither_counts_nor_fails(self):
        for heading in ("### Proposal wording in another file", "### Proposal 2: again",
                        "### Proposal 3", "### Proposal 2.5"):
            with self.subTest(heading=heading):
                text = FILLED + f"\n## Notes\n\n{heading}\n\nWhy: x.\n"
                result = check_text(text)
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_proposal_that_sits_only_under_notes_is_missing(self):
        head, tail = FILLED.split("### Proposal 2:", 1)
        text = head + "## Notes\n\n### Proposal 2:" + tail
        self.assertRefused(text, "proposal 2 has no section `### Proposal 2`")

    def test_notes_heading_in_a_fence_or_an_excerpt_does_not_end_the_check(self):
        text = replace_once(FILLED, "    Text on one line.", "    ## Notes\n    Text on one line.")
        self.assertEqual(check_text(text).returncode, 0)
        head, tail = FILLED.split("### Proposal 2:", 1)
        text = head + "```\n## Notes\n```\n\n### Proposal 2:" + tail
        self.assertEqual(check_text(text).returncode, 0)

    # Excerpts are literal text.
    def test_fence_in_an_excerpt_does_not_hide_later_proposals(self):
        text = replace_once(FILLED, "    Text that continues on a second line.",
                            "    ```markdown\n    Text that continues on a second line.")
        result = check_text(text)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_comment_markers_across_excerpts_do_not_hide_proposals(self):
        text = replace_once(FILLED, "    Text that continues on a second line.",
                            "    <!-- Text that continues on a second line.")
        text = replace_once(text, "    Listed first.", "    Listed first. -->")
        result = check_text(text)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_heading_in_an_excerpt_is_not_a_section(self):
        text = replace_once(FILLED, "### Proposal 2: a-writing.md:3 · ZED-2 · minor\n\n"
                            "Why: the title is long. Instead of 1.\n\nBefore:\n\n"
                            "    | ZED-1 | pass |  |  |  |\n",
                            "")
        text = replace_once(text, "    Text on one line.",
                            "    Text on one line.\n    ### Proposal 2: quoted")
        self.assertRefused(text, "row ZED-2: proposal 2 has no section")

    # One section per proposal number, with its fields.
    def test_heading_only_section(self):
        text = FILLED[: FILLED.index("Why: the title is long.")]
        self.assertRefused(text, "proposal 2: no `Why: <reason>`, `Before:`, `After:`")

    def test_two_sections_with_one_number(self):
        text = FILLED + "\n### Proposal 2: SKILL.md:8 · CORE-1 · minor\n\nWhy: x.\n\n" \
            "Before:\n\n    a\n\nAfter:\n\n    b\n"
        self.assertRefused(text, "proposal 2: second section with this number")

    def test_one_empty_excerpt_is_valid(self):
        insertion = replace_once(FILLED, "Before:\n\n    Text that continues on a second "
                                 "line.\n", "Before:\n")
        deletion = replace_once(FILLED, "After:\n\n    Listed first.", "After:\n")
        for text in (insertion, deletion):
            result = check_text(text)
            self.assertEqual(result.returncode, 0, result.stderr)

    # An actionable proposal.
    def test_both_excerpts_empty(self):
        text = replace_once(FILLED, "Before:\n\n    | ZED-1 | pass |  |  |  |\n", "Before:\n")
        text = replace_once(text, "After:\n\n    Listed first.", "After:\n")
        self.assertRefused(text, "proposal 2: Before and After are both empty")

    def test_heading_number_must_be_whole(self):
        for heading in ("### Proposal 2.5:", "### Proposal 2-3:", "### Proposal 2a:"):
            with self.subTest(heading=heading):
                text = replace_once(FILLED, "### Proposal 2:", heading)
                self.assertRefused(text, "row ZED-2: proposal 2 has no section",
                                   f"heading '{heading}")

    def test_each_missing_header_field(self):
        for line in ("Files: SKILL.md, references/\n", "Base: main\n", "Mode: auto\n",
                     "Long files: none\n"):
            field = line.split(":")[0]
            with self.subTest(field=field):
                self.assertRefused(replace_once(FILLED, line, ""),
                                   f"header: no `{field}:` line")

    def test_applicable_verdict_without_evidence(self):
        for old, new, problem in (
                ("| pass |  | SKILL.md:8 |", "| pass |  |  |", "row CORE-1: pass without evidence"),
                ("| partial | minor | a-writing.md:3 |", "| partial | minor |  |",
                 "row ZED-2: partial without evidence"),
                ("| fail | major | SKILL.md:9 |", "| fail | major |  |",
                 "row CORE-2: fail without evidence")):
            with self.subTest(problem):
                self.assertRefused(replace_once(FILLED, old, new), problem)

    def test_unreadable_file_is_a_usage_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "q.md"
            path.write_text(FILLED, encoding="utf-8")
            path.chmod(0)
            try:
                if os.access(path, os.R_OK):
                    self.skipTest("running as a user who can read any file")
                result = run("check", str(path))
            finally:
                path.chmod(0o600)
        self.assertEqual(result.returncode, 2)
        self.assertIn(f"cannot read {path}", result.stderr)
        self.assertNotIn("Traceback", result.stderr)

    def test_file_that_is_not_utf8_is_a_usage_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "q.md"
            path.write_bytes(b"\xff\xfe broken")
            result = run("check", str(path))
        self.assertEqual(result.returncode, 2)
        self.assertIn("is not UTF-8", result.stderr)

    def test_unwritable_output_is_a_usage_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = run("new", "--files", "x", "-o", str(Path(tmp) / "no-dir" / "q.md"))
        self.assertEqual(result.returncode, 2)
        self.assertIn("cannot write", result.stderr)
        self.assertNotIn("Traceback", result.stderr)

    def test_permission_error_in_the_rule_files_path_test(self):
        script = load_script()
        real_is_dir = Path.is_dir

        def is_dir(self):
            if self.name == "knowledge":
                raise PermissionError(13, "Permission denied", str(self))
            return real_is_dir(self)

        err = io.StringIO()
        with mock.patch.object(Path, "is_dir", is_dir), contextlib.redirect_stderr(err):
            code = script.main(["--skill-dir", str(SKILL), "check", "-"])
        self.assertEqual(code, 2)
        self.assertIn("cannot access", err.getvalue())

    def test_missing_file_is_a_usage_error(self):
        result = run("check", str(FIXTURES / "no-such-file.md"))
        self.assertEqual(result.returncode, 2)
        self.assertIn("no file", result.stderr)


class LongFiles(unittest.TestCase):
    """A Markdown file over 2,000 words is listed by `new`, and `check` wants an answer for it."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)

    def write(self, name, words):
        path = self.folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("word " * words, encoding="utf-8")
        return str(path)

    def filled(self, *answers):
        """The questionnaire of self.folder with every row a pass, and one answer per long file."""
        text = run("new", "--files", str(self.folder)).stdout
        text, rows = re.subn(r"\|  \|  \|  \|  \|$", "| pass |  | a.md:1 |  |", text, flags=re.M)
        text = text.replace("Summary: pass 0", f"Summary: pass {rows}")
        for answer in answers:
            text = re.sub(r"words\):$", f"words): {answer}", text, count=1, flags=re.M)
        return text

    def test_a_file_over_the_signal_is_listed_and_one_at_it_is_not(self):
        over, at = self.write("over.md", 2001), self.write("at.md", 2000)
        result = run("new", "--files", over, at, over)
        self.assertIn(f"\nLong files: `{over}`\n", result.stdout)
        self.assertEqual(result.stdout.count(f"\n- `{over}` (2001 words):\n"), 1)
        self.assertNotIn(f"`{at}`", result.stdout)
        self.assertEqual(result.stderr, "")

    def test_no_long_file_needs_no_answer(self):
        self.write("short.md", 10)
        text = self.filled()
        self.assertIn("\nLong files: none\n", text)
        self.assertNotIn("## Long files", text)
        self.assertEqual(check_text(text).returncode, 0)

    def test_a_folder_is_searched_for_markdown_files_only(self):
        upper = self.write("references/UPPER.MD", 2500)
        deep = self.write("references/deep.md", 2500)
        self.write("script.py", 2500)
        out = run("new", "--files", str(self.folder)).stdout
        self.assertIn(f"\nLong files: `{upper}`, `{deep}`\n", out)

    def test_a_missing_file_and_one_that_is_not_markdown_can_be_named(self):
        gone, script = str(self.folder / "gone.md"), self.write("script.py", 2500)
        result = run("new", "--files", gone, script)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(f"Files: {gone}, {script}\n", result.stdout)
        self.assertIn("\nLong files: none\n", result.stdout)
        self.assertIn(f"not counted, not found or not readable: {gone} ", result.stderr)

    def test_two_long_files_need_two_answers(self):
        first, second = self.write("a, one.md", 2100), self.write("b.md", 2200)
        text = self.filled("3", "It is one closed set of rules.")
        result = check_text(text)
        self.assertEqual(result.returncode, 0, result.stderr)
        for path in (first, second):
            with self.subTest(removed=path):
                result = check_text(re.sub(rf"(?m)^- `{re.escape(path)}`.*\n", "", text))
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"long file {path}: no entry", result.stderr)
        result = check_text(self.filled("3"))
        self.assertEqual(result.returncode, 1)
        self.assertIn(f"long file {second}: no answer", result.stderr)
        self.assertNotIn(f"long file {first}", result.stderr)

    def test_a_wrapped_header_still_names_every_long_file(self):
        self.write("a, one.md", 2100)
        second = self.write("b.md", 2200)

        def wrapped(text):
            return replace_once(text, f"`, `{second}`\n", f"`,\n`{second}`\n")

        unanswered = wrapped(self.filled("3"))
        removed = re.sub(rf"(?m)^- `{re.escape(second)}`.*\n", "", unanswered)
        cut_off = replace_once(self.filled("3", "4"), f"`, `{second}`\n", "`,\n")
        for text, problem in ((unanswered, f"long file {second}: no answer"),
                              (removed, f"long file {second}: no entry"),
                              (cut_off, "is not a list of paths")):
            with self.subTest(problem=problem):
                result = check_text(text)
                self.assertEqual(result.returncode, 1)
                self.assertIn(problem, result.stderr)
        result = check_text(wrapped(self.filled("3", "Every reader needs it.")))
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_text_before_the_questionnaire_changes_nothing(self):
        self.write("a.md", 2100)
        second = self.write("b.md", 2200)
        complete, unanswered = self.filled("3", "Every reader needs it."), self.filled("3")
        for before in ("Here is the completed questionnaire.\n",
                       "Files: two\nBase: main\nMode: report\nLong files: none\n\n",
                       "Summary: all rules are judged.\n\n",
                       "| Rule | Verdict |\n|---|---|\n| CORE-1 | pass |\n\n",
                       "## Long files\n\n- `%s`: it stays whole.\n\n" % second,
                       "## Proposal\n\n## Notes\n\n",
                       "```markdown\n", "<!-- a note\n", "\ufeff"):
            with self.subTest(before=before):
                result = check_text(before + complete)
                self.assertEqual(result.returncode, 0, result.stderr)
                result = check_text(before + unanswered)
                self.assertEqual(result.returncode, 1)
                self.assertIn(f"long file {second}: no answer", result.stderr)

    def test_a_byte_order_mark_in_a_file_changes_nothing(self):
        path = self.folder / "q.md"
        path.write_text(FILLED, encoding="utf-8-sig")
        result = run("check", str(path))
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_a_questionnaire_without_its_title_is_refused(self):
        result = check_text(replace_once(FILLED, "# Rule questionnaire\n", ""))
        self.assertEqual(result.returncode, 1)
        self.assertIn("no `# Rule questionnaire` heading", result.stderr)

    def test_only_the_long_files_field_may_be_wrapped(self):
        self.write("a.md", 2100)
        text, script = self.filled("3"), load_script()
        for field in script.HEADER_FIELDS:
            with self.subTest(field=field):
                result = check_text(replace_once(text, f"\n{field}: ", f"\n{field}:\n"))
                expected = 0 if field == script.LONG_FIELD else 1
                self.assertEqual(result.returncode, expected, result.stderr)
                empty = re.sub(rf"(?m)^{field}: .*$", f"{field}:", text)
                self.assertEqual(check_text(empty).returncode, 1)

    def test_an_answer_may_stand_below_its_entry(self):
        self.write("a.md", 2100)
        for gap in ("\n  ", "\n\n    "):
            with self.subTest(gap=gap):
                text = self.filled().replace("words):\n", f"words):{gap}Every reader needs it.\n")
                result = check_text(text)
                self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()

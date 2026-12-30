"""Tests of skills/readwhen/scripts/mermaid_link.py. They need no network."""
import base64
import json
import subprocess
import sys
import unittest
import zlib
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "skills" / "readwhen" / "scripts" / "mermaid_link.py"
LINK_START = "https://trymermaid.app/edit#pako:"


def run(source):
    result = subprocess.run([sys.executable, str(SCRIPT)], input=source.encode("utf-8"),
                            capture_output=True)
    return result.returncode, result.stdout.decode("utf-8"), result.stderr.decode("utf-8")


class MermaidLink(unittest.TestCase):
    def test_link_decodes_to_the_exact_source(self):
        source = 'flowchart TD\n  A["Zażółć → 日本 🙂"] --> B\n\n'
        code, out, err = run(source)
        self.assertEqual(code, 0, err)
        link = out.strip()
        self.assertTrue(link.startswith(LINK_START), link)
        token = link[len(LINK_START):]
        packed = base64.urlsafe_b64decode(token + "=" * (-len(token) % 4))
        state = json.loads(zlib.decompress(packed).decode("utf-8"))
        self.assertEqual(state["code"], source)

    def test_blank_input_fails_without_a_link(self):
        for source in ("", " \n\t\n"):
            with self.subTest(source=source):
                code, out, err = run(source)
                self.assertNotEqual(code, 0)
                self.assertEqual(out, "")
                self.assertIn("no diagram on standard input", err)


if __name__ == "__main__":
    unittest.main()

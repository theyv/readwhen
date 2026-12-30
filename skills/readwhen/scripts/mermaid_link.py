#!/usr/bin/env python3
"""Print an "Open in TryMermaid" link for a Mermaid diagram.

Reads the diagram code from standard input, without the ```mermaid fence, and prints a
trymermaid.app link that opens it in the editor. The diagram travels in the link's fragment.
"""

import argparse
import base64
import json
import sys
import zlib

parser = argparse.ArgumentParser(
    description=__doc__,
    formatter_class=argparse.RawDescriptionHelpFormatter,
    epilog="Example: python3 mermaid_link.py < diagram.mmd",
)
parser.parse_args()

code = "" if sys.stdin.isatty() else sys.stdin.read()
if not code.strip():
    parser.print_usage(sys.stderr)
    sys.exit("mermaid_link.py: error: no diagram on standard input; pipe a .mmd file in, as in the example of --help")

state = {
    "code": code,
    "mermaid": json.dumps({"theme": "default"}),
    "grid": True,
    "panZoom": True,
    "rough": False,
    "updateDiagram": True,
}
compressed = zlib.compress(json.dumps(state).encode("utf-8"), level=9)
token = base64.urlsafe_b64encode(compressed).decode("ascii").rstrip("=")
print(f"https://trymermaid.app/edit#pako:{token}")

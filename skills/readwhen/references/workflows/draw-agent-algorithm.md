# Draw Agent Algorithm: draw how a skill, a workflow or a multi-agent system works, as Mermaid diagrams

Use when: the user asks for a diagram of the algorithm that a skill, a workflow or a multi-agent system follows, or of its structure, also of one that is only planned.  
Who: you, a drawer. You read the subject and draw it. You change no file of the subject.  
Output: a `.mmd` file for each Mermaid diagram, with its path and an "Open in TryMermaid" link in your reply, a list of what the diagrams leave out, and the defects of the subject that the drawing showed.

The subject is the skill, workflow or system the user names, or the planned design of one. There are three kinds of drawing:

- the big picture: the agents of the subject, each under the agent that starts it, the fallback when one cannot start a subagent, and each loop with its count;
- the workflow detail: the steps in order, with their decisions, loops and stops;
- the structure: the files and roles of the subject.

## Steps

01. **Load the rules.** If you started here without [core-rules.md](../knowledge/core-rules.md), read it first: it holds the terms and the CORE rules.

02. **Find the subject and what to draw.** Take the subject from the user's words. Draw the kinds the user asks for; when the request does not make the kind clear, draw the big picture. When the subject is unclear or several things match, ask the user before you read on; when you run as a subagent, return the question to whoever started you instead.

03. **Read the real text of the subject.** Read the whole of its router, every workflow and role it names, and every file they point to that holds a step or a decision. For a script, run its `--help`. Read its code only when the help does not say what it reads, writes or stops on. For a planned design, read its plan, approved or still a draft; its sections are the sources. Never draw from memory or from a description alone.

04. **List the items.** Make a working list with one row for each item the drawing shows: for the big picture, each agent, each start of a subagent, each fallback and each loop; for the workflow detail, each step, decision, loop and stop. Give each row:
    - its source: the file and the step, or the section of the plan;
    - who runs it: you, a fresh role or subagent, a script, or the human;
    - the files it reads and the files it writes.

    When the text does not say something, write UNKNOWN in that cell. Do not fill the gap.

05. **Draw the big picture, when step 02 chose it.** Draw a `flowchart TD` from the list, with the conventions below, in about 10 nodes: one node for each agent, each below the agent that starts it; an edge labeled "spawn" for each start of a subagent; an edge for each fallback, labeled with its case; and each loop with its count. Draw no step numbers and no subgraphs.

06. **Draw the workflow detail, when step 02 chose it.** Draw a `flowchart TD` from the list, with the conventions below: one node for each row, one edge for each hand-over, and a file node for each file a step reads or writes. A workflow that a step follows is one subroutine node; draw its own steps only when the user asks for them.

07. **Draw the structure, only when the user asks for it.** Draw one `flowchart LR` of the files and roles of the subject, with the conventions below. A file or a role is a node; an edge says "routes to", "runs" or "reads".

08. **Check each drawing against the text.** Take every node and every edge, and find its row in the list and its place in the source. Fix the drawing, not the text. Draw again, at most once, any node or edge the text does not support; remove one that still does not match, and list it with the defects of step 09.

09. **List the defects the drawing showed.** A defect is a dead end, a loop with no limit, a step that nobody runs, a decision with a missing branch, or two files that disagree. Note each defect with its file and step. Edit nothing.

10. **Deliver.** Save each diagram, without the Mermaid fence, as a `.mmd` file in a work folder: where the project keeps such work, or else a temporary folder. In your reply, give each file's path and, under it, an "Open in TryMermaid" link, which `python3 <this skill's folder>/scripts/mermaid_link.py < <file>.mmd` prints. Then write one line for each diagram that says what it leaves out, then the defects from step 09. Put the Mermaid blocks into your reply or into a Markdown file only when the user asks for it.

## Conventions

- **One diagram type: `flowchart`.** Use `TD` for the big picture and the workflow detail, and `LR` for a structure.
  Why: boxes and arrows are all that the three kinds need, one syntax is enough, and GitHub renders it.

- **A node is one item of the list, with its source.** The label holds the step number or the name, and under it the source file name and step; in the big picture, the agent's role and the workflow it follows, with no step number. Put every label in double quotes and break lines with `<br/>`. A node holds no procedure text.
  Why: the reader finds the source from the node, the text stays the one home of the procedure, and quotes keep a colon or a parenthesis from breaking the parser.

- **The shape of a node says what it is.**

  | Item | Shape | Mermaid |
  |---|---|---|
  | start or end | stadium | `A(["..."])` |
  | a step you run | rectangle | `A["..."]` |
  | a fresh role or subagent | hexagon | `A{{"..."}}` |
  | a script, or another workflow that the step tells you to follow | subroutine | `A[["..."]]` |
  | the human answers or approves | parallelogram | `A[/"..."/]` |
  | a decision | diamond | `A{"..."}` |
  | a file that is read or written | cylinder | `A[("...")]` |

  Why: the reader sees who runs a step without reading the labels.

- **The line of an edge says what moves.** Use `-->` for the order of steps or a start of a subagent, `-.->` from a file into the step that reads it, and `==>` from a step into the file it writes. Label every edge that leaves a decision with its answer. Label the edge that loops back with its condition and its limit, such as "again, at most 3 times". When the text gives no limit, label it "no limit in the text". Put every edge label in double quotes, such as `-->|"spawn"|`.
  Why: a drawing that hides a loop's limit hides the most common defect of an agent system.

- **A diagram has at most 25 nodes.** When it has more, draw an overview where each box is one part of the drawing, and then one diagram for each part. Give every subgraph its own unique ID.
  Why: a larger diagram cannot be read, and GitHub merges subgraphs that share a name.

- **Write arrows in ASCII.** Use `-->`, `-.->` and `==>`, never Unicode arrows.
  Why: a Unicode arrow parses in some renderers and fails on GitHub.

- **Draw in the dark theme unless the user asks for another.** Start each diagram with these four lines, above the `flowchart` line: `---`, `config:`, `  theme: dark` (indented by two spaces), `---`. Do not use the `%%{init}%%` directive.
  Why: dark is the default the owner chose, and Mermaid deprecated the directive in version 10.5 in favour of the frontmatter.

## Where these conventions come from

Checked on 2026-12-09: the syntax of the shapes, edges, subgraphs, quoted labels and the frontmatter follows the Mermaid documentation.

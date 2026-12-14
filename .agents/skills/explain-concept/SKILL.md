---
name: explain-concept
description: "Explain a concept, mechanism, architecture, or comparison by automatically choosing short text, a table, an ASCII flow, a static diagram, or an interactive visual according to complexity and reader need. Use for requests to understand how or why something works. Do not invoke for ordinary implementation or action requests unless an explanation is also requested."
---

# explain-concept

## Purpose

Choose the smallest explanation format that makes the requested mechanism clear.
State the central point first. Explain what changes, what causes the change, and what constrains the result.
Use exact production terms and source-grounded relationships. Add visual detail only when it improves understanding.

## Triggers

- The user asks what a concept means, how a mechanism works, or why an outcome occurs.
- The user asks to understand an architecture, dependency, lifecycle, or comparison.
- An explanation needs a different format because text alone obscures the important relationship.

Do not activate for a routine fix, build, edit, or command request without an explanation request.
Honor an explicitly requested format when it can represent the subject accurately.

## Inputs

| Input | Handling |
|---|---|
| Concept or question | Resolve from the request and available context. |
| Reader knowledge and desired depth | Infer from the conversation; ask only when the answer materially affects the explanation. |
| Relevant source or current implementation | Inspect when available. Distinguish observed behavior from an illustrative model or target design. |
| Output constraints | Honor requested format, destination, accessibility, offline operation, and export needs. |

Conceptual explanations do not require a PRD, task ID, delivery plan, or approval record.

## Applicable profiles

All profiles and general technical explanations. Use stack-specific terms only when the subject requires them.
Scientific explanations use the real physical mechanism and stated units; software explanations use actual components and contracts.

## Authority

| Action | Limit |
|---|---|
| Read | Relevant authorized sources and repository context. Use existing context tools only when available and useful. |
| Write | The requested explanation and any supporting artifact within the requested workspace or destination. |
| Execute | Available local rendering and bounded checks needed for the explanation artifact. |
| External actions | An explanation does not authorize installation, publishing, configuration changes, or contacting live product services. |

Proceed with ordinary explanation and local artifact work within the request. Do not add an approval gate for choosing a format.

## Procedure

1. Identify the question, reader, known facts, and the relationship the reader must understand.
2. Verify uncertain or current claims through applicable authoritative sources. Keep missing facts and assumptions explicit.
3. Select the format using the table below. Explain the choice briefly only when the choice affects the deliverable.
4. Describe the mechanism before code syntax. Name inputs, transformations, outputs, constraints, and failure states when relevant.
5. Use examples that preserve the mechanism. Do not introduce invented physical analogies or unrelated implementation detail.
6. Check factual fidelity and readability. Validate any generated artifact before presenting it.

| Reader need or concept complexity | Default format | Escalate when |
|---|---|---|
| One definition, fact, or short causal chain | A few clear sentences | Multiple relationships cannot be followed reliably in prose. |
| Parallel choices, properties, or trade-offs | Table | Ordering or interaction carries the main meaning. |
| Components, dependencies, request order, or state transitions | ASCII flow in chat; static diagram when useful | Spatial structure or changing state materially improves understanding. |
| Spatial structure, physical parts, or a dense topology | Static drawing or diagram with concise annotations | A changing input or transition must be explored to explain the outcome. |
| Dynamic cause and effect or parameter interaction | Interactive artifact when available and useful | Use static state comparisons when interaction adds no explanatory value or cannot be verified. |
| Scientific data, publication figure, or an exportable plot | Standard plotting tools and a standalone artifact | Use interaction only when requested or needed for exploration. |

Select for understanding, not word count or novelty. A complex subject can still need only a focused table or diagram.
Split dense explanations into an overview and linked details. Preserve all material relationships and disclose intentional omissions.
When redrawing a source, record changed grouping, merged nodes, and omitted details; never invent or silently drop a relationship.
Keep raw Mermaid out of chat. Store Mermaid only in persistent Markdown files under `explanations/`.

For HTML, use the available `artifact-creator` skill and global artifact rules.
Keep the Flexoki Inky Paper palette, Atkinson Hyperlegible typography, continuous flow, and visible diagnostic information.
Do not hide the explanation behind required tab changes, steppers, or click-gated controls.
If the required artifact skill is unavailable, explain with text, tables, or a static diagram and disclose the limitation.

For every formula, immediately define each variable, its meaning, and its units; label dimensionless quantities explicitly.
Use semantic HTML for equations in HTML output. Do not emit raw unparsed LaTeX.

For interactive artifacts, define one state model for geometry, values, units, captions, and status.
Keep a complete static fallback. Support keyboard use, reduced motion, and readable labels.
Check all reachable discrete states, transitions, reversals, and boundary inputs before claiming verification.
For continuous inputs, record domain limits and checked boundary values; sampled frames do not prove every intermediate value.
Check connector clearance and text bounds in every affected state. Moving lines must not cross labels or structural borders.
If an interactive artifact cannot be checked, provide a verified static explanation or identify the missing checks explicitly.

## Outputs

- A direct explanation in the selected format, with sources and assumptions when needed.
- A linked supporting artifact only when it improves understanding or the user requests one.
- For artifacts, a concise account of what was checked and any limitations.

Keep explanation artifacts separate from canonical architecture or product decisions unless the request includes updating those documents.

## Checks

| Check | PASS condition |
|---|---|
| Format fit | The format exposes the important mechanism without unnecessary interaction or visual detail. |
| Fidelity | Names, relationships, values, and claims match the cited source or are explicitly illustrative. |
| Mechanism | Causes and constraints appear before syntax; unsupported assumptions remain visible. |
| Formula clarity | Every variable has its meaning and units immediately below its formula. |
| Visual clarity, when affected | Labels, connectors, reading order, and narrow layouts remain readable. |
| Dynamic behavior, when affected | All reachable discrete states and required transition/boundary checks have current evidence. |
| Accessibility and fallback, when affected | Keyboard, reduced motion, and the complete static explanation work. |

Report executed artifact checks as `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`.
Ordinary text explanations do not require a ceremonial check report.

## Failure handling

| Condition | Response |
|---|---|
| Required fact is unknown | State the uncertainty and what evidence would resolve it. Continue the supported explanation. |
| Requested format hides an essential relationship | State the limitation and add the smallest complementary explanation. |
| Rendering or interaction cannot be checked | Use a verified simpler format or report the missing checks without claiming validation. |
| Source and target design disagree | Label both and retain the source distinction. Do not manufacture an accepted decision. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Technical claims remain accountable to their cited source or named domain owner.

## Provenance

Authored for Dev Brain on 2026-11-13 from the user's explanation-format requirement and global visual rules.
Referenced from repo [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design/blob/f6db0decea96de66b901331a0f79a8d4b147ebae/skills/diagram-design/SKILL.md) — relationship-first format selection, diagram fidelity, and accessible geometry checks.
Referenced from repo [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy/blob/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/SKILL.md) — shared model state for visual readouts and transition verification, without mandatory physical analogies.
Methods adapted in owned wording. No upstream files, renderers, scripts, or assets are bundled by this skill.

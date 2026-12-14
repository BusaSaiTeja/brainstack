# Design Governance

The design owner approves semantic roles and interaction rules; component owners maintain behavior.
Use [decision records](../04-decisions/README.md) when established patterns change.

## Contribution checks

- Use semantic tokens and register custom text and shadow roles in class merge configuration.
- Verify applicable states, names, focus, keyboard, reduced motion, and representative responsive widths.
- Run typecheck, lint, token checks, and meaningful tests before accepting shared changes.

## Drift evidence

Record a current location, reproducible symptom, user impact, owner, and correction condition.
No historical findings are assumed to exist in this project.
Revalidate old findings before changing source.

## Completion boundary

A component is accepted when its consumers, responsibility, states, and evidence are clear.
Do not require unused abstractions or tests that repeat implementation syntax.
GAP — the design owner must define component review and browser support evidence.

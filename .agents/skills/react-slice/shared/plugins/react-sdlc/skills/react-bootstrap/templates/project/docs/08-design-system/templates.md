# Page Templates

These composition patterns guide implementation; they do not claim a component exists for every pattern.

| Pattern | Structure | Use |
| --- | --- | --- |
| T1 List | Title, actions, filters, results, paging | Registers and queues |
| T2 Dashboard | Scope, period, measures, explanations, drill-through | Monitoring and summaries |
| T3 Record | Identity, status, tabs or sections, related information | Detail consoles |
| T4 Form | Purpose, inputs, validation, pending state, result | Creation and modification |
| T5 Matrix | Row and column meaning, selection, summary, effects | Capability editing |

Each data surface handles loading, empty, error, denied, and loaded states where applicable.
Reserve loading space and keep action ownership clear.
Preserve input after write failure, prevent duplicate submission, and explain conflict recovery.
Document a new pattern when existing patterns cannot express the user task clearly.

# 16. Code Review Protocol

[Previous](15-glossary.md) | [Index](README.md)

Review changed behavior and its impact using the affected layers below.
Security applies throughout; the final layer consolidates authorization evidence.

| Order | Layer | Review focus |
| --- | --- | --- |
| 1 | Persistence invariants | Ownership, constraints, transactions, concurrency, retry safety, and lifecycle |
| 2 | HTTP contract | Method, path, inputs, paging, status, content type, errors, and authorization |
| 3 | Adapters and mocks | Wire validation, mapping, dates, nulls, numbers, and behavior parity |
| 4 | Cache behavior | Complete keys, invalidation, partial outcomes, and identity cleanup |
| 5 | User interaction | Five states, pending writes, recovery, focus, keyboard, responsive layout, and measured performance |
| 6 | Access verification | Server identity, route eligibility, record scope, actions, and sensitive exports |

For frontend changes, mark unavailable backend layers NOT RUN or out of scope with a reason.
Do not invent database findings from mocks or demand platform-specific conventions without a contract.

Each finding needs a location, trigger, consequence, severity, and actionable correction.
Recheck the source after a fix. Keep optional improvements separate from defects.
Use typecheck, lint, and meaningful tests for behavior; validate links and source claims for documentation.

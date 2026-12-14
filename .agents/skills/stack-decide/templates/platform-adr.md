# ADR-{{ID}}: Platform and stack for {{PRODUCT_OR_CAPABILITY}}

## Title and status

| Field | Value |
|---|---|
| Status | proposed |
| Date | {{DATE}} |
| Decision owner | technical-owner |
| Requirement IDs | {{REQUIREMENT_IDS}} |
| Selected profiles | {{PROFILE_IDS}} |
| Supersedes / superseded by | {{ADR_LINKS_OR_NONE}} |

## Context and decision drivers

| Driver | Requirement IDs | Target or constraint | Hard or preference | Source or GAP |
|---|---|---|---|---|
| Users and devices | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Browser and OS versions | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Distribution | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Native features | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Offline journeys | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Local data | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Background timing | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| SEO | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Accessibility | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Budgets | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |
| Backend constraints | {{IDS}} | {{VALUE}} | {{HARD_OR_PREFERENCE}} | {{SOURCE_OR_GAP}} |

## Options considered

| Option | Profile IDs | Hard requirements met | Spike evidence | Main risks |
|---|---|---|---|---|
| {{OPTION}} | {{PROFILE_IDS}} | {{MET_FAILED_OR_NOT_RUN}} | {{SPIKE_IDS}} | {{RISKS}} |

| Spike | Requirement IDs | Weakest target | PASS condition | Result | Evidence |
|---|---|---|---|---|---|
| SPIKE-01 | {{IDS}} | {{TARGET}} | {{CONDITION}} | NOT RUN | {{RUN_REPORT_OR_LOG}} |

| Scenario | Option | Result | Evidence |
|---|---|---|---|
| Disconnect, terminate, restart | {{OPTION}} | NOT RUN | {{EVIDENCE}} |
| Upgrade, account switch, reconnect, recovery | {{OPTION}} | NOT RUN | {{EVIDENCE}} |
| Pending writes, duplicates, conflicts | {{OPTION}} | NOT RUN | {{EVIDENCE}} |
| Storage failure, synchronization timing | {{OPTION}} | NOT RUN | {{EVIDENCE}} |

## Decision and rationale

Selected option: {{OPTION}}. Profiles: {{PROFILE_IDS}}. Package records and status: {{PACKAGE_IDS}} - candidate.
Rationale: {{REQUIREMENT_LINKED_REASONS}}.

## Consequences and risks

| Consequence or risk | Impact | Mitigation | Owner role |
|---|---|---|---|
| {{ITEM}} | {{IMPACT}} | {{MITIGATION}} | {{ROLE}} |

GAP: {{MISSING_INPUT}} - owner: {{ROLE}} - acceptance: {{CONDITION}}

## Owner, review condition and evidence links

| Field | Value |
|---|---|
| Decision owner and decision record | technical-owner - {{DECISION_OR_PENDING}} |
| Review condition | {{EVENT_THAT_REOPENS_THIS_ADR}} |
| Evidence links | {{RUN_REPORTS_AND_CAPTURES}} |

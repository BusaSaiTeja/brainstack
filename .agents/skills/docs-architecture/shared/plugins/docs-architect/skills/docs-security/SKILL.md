---
name: docs-security
description: "Use when a product needs its security design or threat model created or changed, or when a slice changes identity, data, file, integration, or trust boundaries. Produces docs/05-security/threat-model.md with data classes, trust boundaries, threats, identity contracts, controls, and a control-to-test matrix linked to SEC and ID rules. Never marks a control verified without execution evidence and never accepts a risk on behalf of its owner."
---

# docs-security

## Purpose

Write and maintain the product threat model: trust, identity, sensitive data, controls, and their verification links.
`sdlc-core/security-review` validates controls against code and evidence. This skill owns the document.

## Triggers

| Trigger | Action |
|---|---|
| Design stage for a new product (lifecycle stage `design`) | Create the threat model from the template. |
| New actor, data class, integration, upload, export, or identity flow | Update sections 1 to 7 in place. |
| A control gains test evidence or a finding | Update the section 8 row with the run link and result. |
| A risk exception is granted, expires, or closes | Update the section 9 row. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| Data classes and retention rules | product-owner, security-owner | `GAP:` row in sections 1 and 7 |
| Actors, components, and topology | `docs-architect/docs-architecture` chapter 02 | `GAP:` in section 2 |
| Identity contract (issuer, session, refresh, cookies) | security-owner, `rules/standards/identity.md` | `GAP:` rows in section 4 |
| API and schema decisions | MD.060, MD.070 | `GAP:` rows in section 5 |
| Test cases and run records | `docs-architect/docs-test-plan` outputs | Section 8 result stays `NOT RUN` |

## Applicable profiles

All product profiles. Apply `rules/universal/security.md` (SEC-01 to SEC-16) and `rules/standards/identity.md` (ID-01 to ID-13).
Browser-only rows (cookies, CSRF, CSP) are `NOT APPLICABLE` with a reason for native-only clients.

## Authority

- Read: architecture, MD.050, API/schema documents, rules files, test plan, run records.
- Write: `docs/05-security/threat-model.md` (or the mapped path) only, plus traceability through `sdlc-core/doc-coherence`.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: data classification, risk acceptance, exceptions, and any `accepted` state (security-owner).

## Procedure

1. Resolve the path from the `security-design` row in `docs/README.md`; else use `docs/05-security/threat-model.md`.
2. If the file exists, go to step 5. Otherwise generate it without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind security-design --param PRODUCT_NAME="<name>" --out docs/05-security/threat-model.md
   ```

3. The template is `plugins/docs-architect/skills/docs-security/templates/threat-model.md`. Keep its nine sections:

   ```text
   1 Scope and data classification            6 Secrets and supply-chain controls
   2 Actors, assets and trust boundaries      7 Privacy, retention and audit
   3 Threat and abuse scenarios               8 Control-to-test matrix
   4 Identity, authorization, tokens/cookies  9 Risks, exceptions, owners and acceptance
   5 Input, file and integration controls
   ```

4. Give each threat a `TH-NN` ID and each control a `CT-NN` ID. Cite SEC or ID rule IDs in every control row.
5. For an update, edit only affected rows. Keep authored rationale and history.
6. Link each control to a case ID in `docs/10-testing/test-cases.md` or an executable test path.
7. Set a section 8 result only from an actual run record. Default to `NOT RUN`.
8. Never write credentials, tokens, real personal data, or exploit payloads that target production.
9. Apply the `sdlc-core/doc-coherence` procedure for changed control and case links.
10. Run the structure check. Fix every FAIL in place.

## Outputs

| Output | Path |
|---|---|
| Threat model | `docs/05-security/threat-model.md` (or the mapped path) |
| Traceability changes | Through `sdlc-core/doc-coherence` |
| Report | Threats and controls added or changed, unverified controls, open exceptions with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind security-design --file <threat-model> --root <project>` | Exit 0; nine sections and their tables present |
| Readiness | Same command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Rule coverage | Read section 8 | Every applicable SEC and ID rule maps to a control row or a justified `NOT APPLICABLE` |
| Evidence honesty | Compare section 8 results with run records | Every `PASS` or `FAIL` cites a run record |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Unknown identity or data decision | `GAP: <decision> - owner: security-owner - acceptance: <condition>`. |
| Control without a test | Keep the row with `NOT RUN` and add a case request for `docs-architect/docs-test-plan`. |
| Exception without expiry or owner | Do not record it as accepted. Raise it to the security-owner. |
| Secret found in an input | Stop. Do not copy it. Report its location to the security-owner. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Document acceptance: `security-owner`; `product-owner` for data classes.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5, `workflow/documentation.md`, and the catalog `security-design` sections.
No upstream method was adapted. No upstream files were copied.

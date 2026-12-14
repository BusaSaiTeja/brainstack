# {{PRODUCT_NAME}} — Deployment runbook

| Document control | Value |
|---|---|
| Product / selected profiles | {{PRODUCT_AND_PROFILES}} |
| Deployment targets | {{TARGETS}} |
| Version / source revision | {{VERSION_AND_SOURCE}} |
| Release owner / operations owner | {{OWNERS}} |
| Status | Draft; no step in this runbook is verified until a release record cites an actual run |
| Related contracts | {{ARCHITECTURE_SECURITY_TEST_PLAN_LINKS}} |

Keep credentials, tokens, and personal data out of this runbook. Name the protected store instead.

## 1. Environment and artifact identity

| Environment | Purpose | Artifact type and identity | Promotion source | Owner |
|---|---|---|---|---|
| {{ENVIRONMENT}} | {{PURPOSE}} | {{IMAGE_DIGEST_BUILD_OR_BUNDLE}} | {{SOURCE_ENVIRONMENT}} | {{OWNER}} |

Build once and promote the tested artifact where the target supports it.

## 2. Configuration and protected prerequisites

| Setting or prerequisite | Location (never the value of a secret) | Owner | Verified by |
|---|---|---|---|
| {{SETTING}} | {{STORE_OR_FILE}} | {{OWNER}} | {{CHECK}} |

## 3. Compatibility and migration order

```text
compatible schema expansion -> packages -> handlers -> checks -> dependent clients -> later removals
```

| Change | Order | Supported older clients / baselines | Repair or restore path |
|---|---|---|---|
| {{CHANGE}} | {{ORDER}} | {{SUPPORTED_VERSIONS}} | {{REPAIR_OR_RESTORE}} |

## 4. Preflight and authorized deployment

| Step | Command or procedure | Authority | Stop condition |
|---|---|---|---|
| {{STEP}} | {{COMMAND_OR_PROCEDURE}} | {{AUTHORIZED_ROLE}} | {{STOP_CONDITION}} |

Serialize deployments. Record the actual operator and time in the release record.

## 5. Smoke checks and observation

| Check | Command or procedure | Expected result | Observation window | Owner |
|---|---|---|---|---|
| {{CHECK}} | {{COMMAND_OR_PROCEDURE}} | {{EXPECTED}} | {{WINDOW}} | {{OWNER}} |

## 6. Repair, restore and mobile recovery

| Failure | Detection | Action (repair, restore, or new release) | Data impact | Owner |
|---|---|---|---|---|
| {{FAILURE}} | {{SIGNAL}} | {{ACTION}} | {{DATA_IMPACT}} | {{OWNER}} |

Schema changes and mobile binaries can need forward repair or a new release. Do not promise instant rollback.

## 7. Owners, escalation and release evidence

| Role | Responsibility | Escalation route |
|---|---|---|
| release-owner | {{RESPONSIBILITY}} | {{ROUTE}} |
| operations-owner | {{RESPONSIBILITY}} | {{ROUTE}} |

Each release writes `docs/12-deployment/releases/<RELEASE-ID>.md` with actual identities, results, and decisions.

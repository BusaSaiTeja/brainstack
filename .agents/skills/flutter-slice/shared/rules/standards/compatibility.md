# Client, API, and data compatibility

Applies to every release that changes a contract, schema, stored data format, or client. Loads for API, schema, client, and release work.
Related: [API](api.md), [backend](../platform/backend.md), [offline sync](offline-sync.md), [web](../platform/web.md), [mobile](../platform/mobile.md), [plan section 6](../../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations).

```text
Expand schema and API -> deploy backend -> release clients that read old and new shapes
  -> migrate or backfill data -> observe supported clients move -> contract (remove old)
```

## Versions and support window

| ID | Required compatibility behavior | Enforcer |
|---|---|---|
| COMPAT-01 | Record client, API, database schema, and local storage schema versions for each release. | Release record review. |
| COMPAT-02 | Define the support window: the oldest web shell, mobile store baseline, patch baseline, and API version still served. | Compatibility matrix in the release record. |
| COMPAT-03 | **Configurable:** Clients send their version. The server can refuse an unsupported version with an explicit upgrade response. | Test with an unsupported version value. |

## Expand then contract

| ID | Required compatibility behavior | Enforcer |
|---|---|---|
| COMPAT-04 | Make schema and API changes additive first. Deploy the expansion before any client depends on it. | Migration order review in the deployment manifest. |
| COMPAT-05 | Make clients tolerate unknown fields and unknown enum values. Map an unknown value to a safe, visible default. | Adapter tests with extra fields and unknown codes. |
| COMPAT-06 | Rename through add, dual-read or dual-write, migrate, then remove. Never rename in place. | Review of migrations and contract diffs. |
| COMPAT-07 | Remove fields, endpoints, columns, or codes only after supported clients migrate. Prove it with usage data or support-window expiry. | Removal checklist with usage evidence and owner role. |
| COMPAT-08 | Migrate legacy response shapes per endpoint, never across the whole surface at once ([API-05](api.md)). | Migration register review. |

## Cached and installed clients

| ID | Required compatibility behavior | Enforcer |
|---|---|---|
| COMPAT-09 | Keep older cached web clients working until they reload. Retain previous chunks and API behavior for a defined window. | Previous-shell test after deployment ([WEB-11](../platform/web.md), [PWA-09](../stack/react-pwa.md)). |
| COMPAT-10 | Keep each supported mobile baseline working against the current API. A forced upgrade is a recorded decision with an owner role. | Oldest supported build tested against the staging API. |
| COMPAT-11 | Migrate or replay persisted local work from older versions ([SYNC-14](offline-sync.md), [SYNC-15](offline-sync.md)). | Upgrade test with pending records from the previous release. |
| COMPAT-12 | Plan for delayed recovery: patches reach devices late, some devices never update, and binary fixes need a store release. | Release record names the slowest recovery path and its backend support. |

## Recovery

| ID | Required compatibility behavior | Enforcer |
|---|---|---|
| COMPAT-13 | Record migration order and a forward repair or restore path. Previous code must still read data that the new release writes. | Rollback rehearsal against migrated data. |
| COMPAT-14 | Keep the previous accepted artifact available for restore during the support window. | Release record links the previous artifact digest. |

Oracle DDL has separate transaction semantics; use reviewed expand, migrate, and contract steps ([Oracle/ORDS](../stack/oracle-ords.md)).
Mobile minimums and baselines come from [MOB-19](../platform/mobile.md); unavailable old-client checks report `NOT RUN`.

# Offline data and synchronization

Applies to clients that cache data locally or accept writes before server confirmation: React PWA, Flutter, and similar clients. Loads with the cache and offline workstream.
Related: [React PWA](../stack/react-pwa.md), [Flutter repository rules](../stack/flutter.md#repository-cache-and-device-behavior), [identity](identity.md), [API](api.md), [compatibility](compatibility.md), [mobile](../platform/mobile.md).

| Data class | Example | Storage | On logout |
|---|---|---|---|
| Credential | Access or refresh token | Memory or platform secure storage | Delete |
| Disposable cache | Query results, cached pages | Query cache, Cache Storage, local tables | Delete |
| Draft | Unsent form input | Durable local database | Apply the retention policy |
| Pending command | Outbox record | Durable transactional local database | Apply the retention policy; never delete silently |
| Preference | Theme, language | Preferences store | Keep or clear per policy |

```text
User action -> local transaction (draft or outbox record + command ID) -> UI shows "queued"
  -> replay on start, focus, online, or schedule -> server call with idempotency key
  -> confirmed | conflict | rejected -> reconcile local state -> remove record at a terminal state
```

## Classes, freshness, and bounds

| ID | Required sync behavior | Enforcer |
|---|---|---|
| SYNC-01 | Classify every stored item into one data class. Record storage, TTL, capacity, encryption need, and logout behavior. | Storage inventory in the architecture state chapter; review. |
| SYNC-02 | Define freshness per domain: stale time, refresh triggers, and the UI signal for stale data. | Tests for stale display and each refresh trigger. |
| SYNC-03 | List the dependent reads that each confirmed mutation invalidates. | Mutation tests for list, detail, and counter views ([REACT-10](../stack/react.md)). |
| SYNC-04 | Bound every cache by entries, bytes, or age. Handle quota errors without losing pending work. | Eviction and quota-exceeded tests. |
| SYNC-05 | Scope caches and local records by identity and tenant. | Account-switch isolation test on a shared device or browser profile. |

## Drafts and durable outbox

| ID | Required sync behavior | Enforcer |
|---|---|---|
| SYNC-06 | Keep drafts and pending commands in durable transactional storage, separate from caches. Query-cache persistence is not an outbox. | Test: clearing caches keeps drafts and outbox records; restart test. |
| SYNC-07 | Report "saved locally" only after the local transaction commits. Show queued and server-confirmed states separately. | Failure-injection test on the local write. |
| SYNC-08 | Store per outbox record: command ID, idempotency key, actor, tenant, payload version, created time, attempts, state, and last error. | Local schema review; fixture for each state. |
| SYNC-09 | Replay in a defined order per aggregate. Run one replay worker per account at a time, coordinated across tabs or isolates. | Concurrent replay test with two tabs or two triggers. |
| SYNC-10 | Retry an ambiguous response with the same idempotency key. The server deduplicates ([API-13](api.md), [DB-09](../stack/oracle-ords.md)). | Lost-response replay test asserts one server effect. |
| SYNC-11 | Bound retries with backoff. Move exhausted records to a visible failed state for explicit retry or discard. | Test after the maximum attempt count. |

## Conflicts and authority

| ID | Required sync behavior | Enforcer |
|---|---|---|
| SYNC-12 | Select a conflict policy per aggregate: reject and keep input, server wins, merge, or manual resolution. Last-write-wins needs a recorded decision. | Stale-version replay test per aggregate. |
| SYNC-13 | Re-check authorization at replay. A revoked user cannot replay queued commands. | Replay-after-revocation test ([ID-13](identity.md)). |

## Migrations, logout, and recovery

| ID | Required sync behavior | Enforcer |
|---|---|---|
| SYNC-14 | Version local schemas. Migrate forward on upgrade without losing pending records. | Upgrade test from the oldest supported local schema with pending records. |
| SYNC-15 | Replay commands created by older client versions, or fail them visibly with retained input ([COMPAT-11](compatibility.md)). | Replay an old-payload fixture against the current API. |
| SYNC-16 | On logout, delete credentials and disposable caches. Apply the owned retention policy to drafts and pending commands; never discard them silently ([ID-11](identity.md), [ID-12](identity.md)). | Logout-with-pending-work test for each policy branch. |
| SYNC-17 | Test disconnect, terminate, restart, upgrade, eviction, account switch, reconnect, duplicate delivery, and partial sync on the weakest supported target. | Offline section of the [test plan](../../profiles/documents/test-plan.md) with recorded runs. |
| SYNC-18 | **Configurable:** Provide a redacted diagnostics export for stuck pending records. | Review of the export content for credentials and personal data. |

Connectivity indicators never prove API reachability ([WEB-03](../platform/web.md)). Server concurrency and idempotency stay authoritative.

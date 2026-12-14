# React PWA additions

Applies to the React PWA profile. Loads only when installation or offline behavior is a selected requirement; every [React rule](react.md) still applies.
Related: [React cache and PWA section](react.md#cache-pwa-and-performance), [web](../platform/web.md), [offline sync](../standards/offline-sync.md), [compatibility](../standards/compatibility.md), [cookie contract](../standards/identity.md#browser-cookie-contract).

`vite-plugin-pwa`, Workbox, and Dexie are candidate packages. They become supported only after the pinned react-pwa combination passes its fixtures.

## Worker update flow

```text
Deploy -> browser revalidates the worker script -> new worker installs and waits
  -> app shows "update available" -> user accepts, or app reaches a safe point
  -> save drafts and pause outbox replay -> skipWaiting -> controllerchange -> one reload
```

| ID | Required PWA behavior | Enforcer |
|---|---|---|
| PWA-01 | Use prompt-style updates by default. Select automatic activation only through an ADR that proves no draft or outbox loss. | Worker configuration review; ADR link for any automatic mode. |
| PWA-02 | Activate a waiting worker only at a safe point. Never drop open drafts or interrupt an outbox write during activation. | Update test with an open draft and a pending outbox record. |
| PWA-03 | Reload once after `controllerchange`. Guard against reload loops across consecutive deployments. | Test with two deployments in sequence. |
| PWA-04 | Keep the worker URL stable. Serve it with revalidation headers ([WEB-09](../platform/web.md)). | Header check on the deployed worker script. |
| PWA-05 | Keep a tested kill switch: a deployable worker that unregisters itself and clears owned caches. | Rehearsal record of the kill-switch deployment on a test host. |

## Cache categories

| ID | Required PWA behavior | Enforcer |
|---|---|---|
| PWA-06 | Assign every request one category: versioned shell, hashed assets, public reads, private reads, writes, or identity. Never cache writes or identity. | Worker route table review; one test per category. |
| PWA-07 | Exclude authenticated responses, `Set-Cookie` responses, and identity endpoints from Cache Storage. | Test asserts that these requests bypass Cache Storage. |
| PWA-08 | Bound each runtime cache by entry count and age. Name caches with a version and, for private data, an identity scope. | Eviction test at the configured bound. |
| PWA-09 | Remove obsolete precaches on activation. Keep chunks that older open clients still need ([COMPAT-09](../standards/compatibility.md)). | Old-client navigation test after a deployment. |

## Storage and durable work

| ID | Required PWA behavior | Enforcer |
|---|---|---|
| PWA-10 | Request persistent storage where supported and record the grant. Design for eviction anyway. | Test on each supported engine with storage cleared; record the `navigator.storage.persisted()` result. |
| PWA-11 | Treat persisted TanStack Query data as a disposable cache. It is never the business outbox. | Test: clearing the query cache leaves drafts and outbox records intact. |
| PWA-12 | Keep drafts and the durable outbox in IndexedDB, with Dexie as the candidate, and version its schema migrations. | Upgrade test from the previous local schema version with pending records. |
| PWA-13 | Treat Background Sync as an enhancement. Also replay on app start, on focus, and on the `online` event. | Replay test on an engine without Background Sync. |
| PWA-14 | Namespace local records by identity. Apply the logout retention policy in [SYNC-16](../standards/offline-sync.md). | Account-switch isolation test. |

## Install and offline obligations

| ID | Required PWA behavior | Enforcer |
|---|---|---|
| PWA-15 | Provide a manifest with name, icons, `start_url`, and `scope` that match the deployed base path ([WEB-06](../platform/web.md)). | Manifest validation; install test on each supported target. |
| PWA-16 | Declare which journeys work offline. Other journeys show an explicit offline state, not a broken page. | Offline tests for each declared journey and for one undeclared journey. |
| PWA-17 | Show queued, failed, and conflict states for pending work. Let the user retry or discard explicitly. | Component tests for each pending-work state. |

Test worker behavior on the weakest supported engine ([WEB-02](../platform/web.md)). Report unavailable engines as `NOT RUN`.

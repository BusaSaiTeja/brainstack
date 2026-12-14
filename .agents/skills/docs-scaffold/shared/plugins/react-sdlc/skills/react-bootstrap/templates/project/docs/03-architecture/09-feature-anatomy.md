# 9. Anatomy of a Feature

[Previous](08-state-management.md) | [Index](README.md) | [Next](10-data-model.md)

Add one capability under `src/features/<name>/`.
Use `api/` for wire adapters and query hooks, `components/` for UI, and `types/` for owned contracts.
Add `hooks/` or `lib/` when their responsibilities justify a separate module.

```text
features/<name>/
  api/          wire DTOs, adapters, queries, and mutations
  components/   feature UI
  types/        domain and transport types
  __tests__/    tests at their owning module boundary
```

Compose the feature from `src/app/router/router.tsx`; do not import a sibling feature.
Define its requirement, access, wire contract, five states, invalidation, and meaningful tests before calling it complete.
Keep business-specific API code in its feature rather than filling shared transport with domain endpoints.

# 11. Design System and UI

[Previous](10-data-model.md) | [Index](README.md) | [Next](12-testing-and-quality.md)

`src/styles/tokens.css` defines raw colors and semantic roles.
Components consume semantic utilities; `src/shared/ui/cn.ts` resolves conditional and conflicting classes.
Custom text and shadow tokens require matching merge registration.

Use [design system chapters](../08-design-system/README.md) for component, page, accessibility, and governance rules.
Data surfaces distinguish loading, empty, error, denied, and loaded states where applicable.
Shared primitives support relevant states without owning business requests or permissions.

Keep useful content visible during regional failure. Reserve loading space to reduce layout movement.
Verify focus, keyboard operation, readable contrast, status labels, and reduced motion.
A token audit covers configured checks; it does not replace visual or accessibility review.

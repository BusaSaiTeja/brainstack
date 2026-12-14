# 3. Layers and Folder Ownership

[Previous](02-system-design.md) | [Index](README.md) | [Next](04-startup-and-boot.md)

`src/app/` is the composition root. It wires providers, routes, and shared mechanisms.
`src/features/<name>/` owns a capability's adapters, hooks, models, and UI.
`src/shared/` owns reusable mechanisms that contain no feature ownership.
`src/styles/` owns semantic design tokens.

```text
app -> feature A -> shared -> styles
  | -> feature B -> shared
  | -> shared
```

Sibling features cannot import each other. Shared modules cannot import features or app modules.
The ESLint resolver and element patterns must keep these boundaries executable.
A shared abstraction needs real consumers or a documented shared requirement.

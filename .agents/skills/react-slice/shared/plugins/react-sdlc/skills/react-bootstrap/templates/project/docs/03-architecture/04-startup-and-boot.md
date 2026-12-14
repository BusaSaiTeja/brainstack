# 4. Startup and Boot

[Previous](03-the-big-picture.md) | [Index](README.md) | [Next](05-routing-and-navigation.md)

`index.html` loads public runtime configuration before the application bundle.
`src/main.tsx` mounts React and initializes shared application mechanisms.
`src/app/providers.tsx` composes global providers; `src/app/router/router.tsx` selects route content.

Keep configuration parsing in `src/shared/config/env.ts`.
Fail visibly when required settings are invalid; do not substitute production credentials or sample identities.
The initial Home route must render without backend connectivity.

When boot changes, verify configuration timing, provider order, root error handling, and a fresh direct route load.
Inspect current source before relying on a specific interceptor or provider order.

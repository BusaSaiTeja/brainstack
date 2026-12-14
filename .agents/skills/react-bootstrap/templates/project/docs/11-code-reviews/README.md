# Code Reviews

Use the [review protocol](../03-architecture/16-code-review-protocol.md) for affected layers.
Review changed behavior, callers, contracts, and realistic failures.

Record each defect with severity, location, trigger, consequence, correction, and verification.
Keep optional improvements separate from release-blocking findings.
Re-evaluate final source after a fix changes the approach.

No historical reviews are copied into this starter.
Use PASS, FAIL, SKIPPED, and NOT RUN accurately.
A frontend review cannot certify an unconfigured backend, identity provider, or deployment.

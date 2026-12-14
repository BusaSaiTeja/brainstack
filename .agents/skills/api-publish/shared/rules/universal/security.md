# Security throughout delivery

Applies to every selected stack. Use a threat model and data classification to select controls and verification depth.
Security ownership starts in requirements and continues through incidents and retirement.

| ID | Required control | Evidence or enforcer |
|---|---|---|
| SEC-01 | Identify assets, actors, trust boundaries, personal data, abuse cases, dependency risks, and release authority. | Threat model linked to requirements and tests. |
| SEC-02 | Enforce least privilege, server-side record/action/tenant checks, and fail-closed sensitive decisions. | Direct denial tests; use the [identity contract](../standards/identity.md). |
| SEC-03 | Validate type, size, format, content type, and business constraints at owned boundaries. Bind SQL; allowlist dynamic identifiers. | Malformed, injection, oversized, and mass-assignment cases. |
| SEC-04 | Encode output; sanitize permitted rich content; assess untrusted HTML, URLs, redirects, and embedded content. | XSS, unsafe URL, and redirect tests. |
| SEC-05 | Define CSRF/CORS, TLS verification, transport headers, CSP, clickjacking protection, and cache policy for deployed browser surfaces. | Real headers and negative-origin tests. |
| SEC-06 | Bound requests, concurrency, expensive searches, uploads, exports, retries, and background jobs. Rate-limit abusive authentication and recovery. | Resource-limit and abuse tests. |
| SEC-07 | Authorize object storage, downloads, and uploads. Check type/signature/size; quarantine or scan when required. | Direct object-access and malicious-file tests. |
| SEC-08 | Treat signed object URLs as expiring credentials. Keep them narrow, short-lived, unlogged, and out of uncontrolled AI/support context. | File-capability review. |
| SEC-09 | Prevent SSRF in server URL fetching: allowlist required destinations and block internal/metadata access, including redirects and resolution changes. | Destination and redirect denial tests where fetching exists. |
| SEC-10 | Keep secrets in protected stores; rotate, revoke, and audit use. Never trust client configuration for secrets or access decisions. | Secret scans, public bundle inspection, rotation evidence. |
| SEC-11 | Minimize retained data; define encryption, backups, retention, deletion, export, and incident access for each sensitive class. | Data lifecycle and restore/deletion checks. |
| SEC-12 | Redact logs, telemetry, crash reports, test fixtures, screenshots, and support exports; audit sensitive state changes without credentials. | Log/telemetry sampling and audit tests. |
| SEC-13 | Pin dependencies, actions, and imported automation; review licenses, known vulnerabilities, advisories, and provenance. | Lockfiles, dependency findings, SBOM/artifact identity where required. |
| SEC-14 | Keep untrusted PR code away from deployment runners, signing material, and production credentials. Use minimal workflow permissions. | Workflow/runner trust review. |
| SEC-15 | Track findings by severity, exploitability, owner, remediation, and expiry. Never suppress unknown findings as an automatic pass. | Release gate and exception register. |
| SEC-16 | Recheck deployed exposure, monitoring, incident response, and recovery. Remove unused access/infrastructure during retirement. | Deployment smoke, restore drill, incident/runbook evidence. |

Use applicable [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) and
[MASVS](https://mas.owasp.org/MASVS/) requirements as the verification checklist; choose relevant assurance and controls for the product.
Scanners provide findings, not proof of complete security. Combine static/dependency/secret checks with direct behavior and manual review.
For REST-specific controls, consult [OWASP REST security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

Every applicable control needs an owner, implementation location, check, and current result.
Use `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`; required unrun checks block readiness.
Approved exceptions record scope, compensating controls, approver, expiry, and the release/content they cover.
Do not claim a source application is secure merely because its pattern was reused.

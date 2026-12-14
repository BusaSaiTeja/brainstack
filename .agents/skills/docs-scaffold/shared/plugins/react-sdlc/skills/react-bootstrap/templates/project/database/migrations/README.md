# Migrations

This folder holds future versioned changes; it is empty until the project owns a database.
Select the engine and runner in `migration-policy.json` before adding migration files.
Define ordering, deployed-client compatibility, recovery, and the runner's applied-version/checksum history.

Configure a repository-local `scripts/*.mjs` file as `ciValidationScript`.
The script must validate the selected migrations against a dedicated isolated database and return nonzero on failure.
It must never connect to a shared or production database from pull-request CI.

Run `npm run migrations:check` to inventory migration files and invoke the configured validator.
With no migrations, it reports `SKIPPED`; it does not connect to a database.
In pull requests, CI rejects changing or removing previously committed migrations. Flyway repeatable `R__*.sql` files are exempt.
The inventory does not establish which migrations are deployed. Apply changes through the project's authorized release process.

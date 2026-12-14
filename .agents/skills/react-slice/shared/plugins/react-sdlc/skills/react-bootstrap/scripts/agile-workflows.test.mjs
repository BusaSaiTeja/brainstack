// Exercise workflow contracts using temporary repositories, never a database.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { inspectTraceability } from '../templates/project/scripts/traceability.mjs';
import { inspectMigrations } from '../templates/project/scripts/migrations.mjs';

async function fixture() {
  return mkdtemp(path.join(os.tmpdir(), 'react-agile-workflow-'));
}

async function put(root, relative, content) {
  const file = path.join(root, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content));
}

async function registry(root, value = { capabilities: [], requirements: [] }) {
  await put(root, 'docs/13-traceability/traceability.json', value);
}

async function policy(root, value = {}) {
  await put(root, 'database/migrations/migration-policy.json', {
    schemaVersion: 1, engine: '', runner: '', ciValidationScript: '', ...value,
  });
}

function git(root, ...args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout.trim();
}

test('neutral and legacy registries produce declared evidence without inferred acceptance', async () => {
  const root = await fixture();
  await registry(root);
  let result = await inspectTraceability(root, {});
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.report.requirements, []);
  assert.equal(result.report.delivery.testSuite.outcome, 'not-reported');
  assert.match(result.report.scope, /does not prove.*acceptance/i);
  await put(root, 'src/view.tsx', 'export const View = 1;\n');
  await put(root, 'docs/manual.md', '# Manual verification\n');
  await registry(root, { units: [{ id: 'feature', sourceFiles: ['src/view.tsx'], verificationEvidence: ['docs/manual.md'] }], artifacts: { guide: 'docs/manual.md' } });
  result = await inspectTraceability(root, {});
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.report.capabilities[0].verificationEvidence, ['docs/manual.md']);
  assert.equal(result.report.delivery.testSuite.outcome, 'not-reported');
});

test('traceability rejects duplicate IDs, unknown links, missing files, and escaped paths', async () => {
  const root = await fixture();
  await registry(root, {
    capabilities: [{ id: 'feature', sourceFiles: ['../outside.txt', 'missing.ts'], requirementIds: ['FR-9'] }, { id: 'feature' }],
    requirements: [{ id: 'FR-1', capabilityIds: ['missing'] }, { id: 'FR-1' }],
  });
  const result = await inspectTraceability(root, {});
  assert.equal(result.ok, false);
  const errors = result.errors.join('\n');
  assert.match(errors, /duplicate identifier feature/);
  assert.match(errors, /duplicate identifier FR-1/);
  assert.match(errors, /unknown capability missing/);
  assert.match(errors, /unknown requirement FR-9/);
  assert.match(errors, /path escapes the repository/);
  assert.match(errors, /file is missing/);
});

test('supplemental requirements expose missing and unmapped FR coverage', async () => {
  const root = await fixture();
  await registry(root, { capabilities: [{ id: 'feature' }], requirements: [] });
  await put(root, 'docs/requirements.md', '| FR-1 | First |\n| FR-2 | Second |\n');
  await put(root, 'docs/13-traceability/requirements.json', {
    requirementsSource: 'docs/requirements.md', requirements: [{ id: 'FR-1', capabilityIds: [], workItems: [] }],
  });
  let result = await inspectTraceability(root, {});
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.report.gaps.missingRequirements, ['FR-2']);
  assert.deepEqual(result.report.gaps.unmappedRequirements, ['FR-1']);
  assert.deepEqual(result.report.gaps.testsNotMapped, ['FR-1']);
  assert.ok(result.warnings.length >= 2);
  await put(root, 'docs/13-traceability/requirements.json', {
    requirementsSource: 'docs/requirements.md', requirements: [{ id: 'FR-3', capabilityIds: ['feature'] }],
  });
  result = await inspectTraceability(root, {});
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /FR-3: identifier is absent/);
});

test('delivery evidence parses closing keywords and explicitly allowed Jira projects only', async () => {
  const root = await fixture();
  await put(root, 'docs/manual.md', '# Review steps\n');
  await registry(root, { capabilities: [{ id: 'feature' }], requirements: [{
    id: 'FR-1', capabilityIds: ['feature'], verificationEvidence: [{ path: 'docs/manual.md' }],
    workItems: ['#42', 'APP-18', 'OTHER-9'],
  }] });
  const event = path.join(root, 'event.json');
  await put(root, 'event.json', { pull_request: { number: 8, body: 'Fixes #42 and APP-18. OTHER-9 is not allowed.' }, head_commit: { message: 'References #99' } });
  const result = await inspectTraceability(root, {
    GITHUB_EVENT_PATH: event, GITHUB_SHA: 'abcdef0123456789', GITHUB_ACTIONS: 'true',
    GITHUB_RUN_ID: '123', GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'owner/repo',
    TRACE_TEST_RESULT: 'success', TRACE_JIRA_PROJECT_KEYS: 'APP',
  });
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.report.delivery.issueReferences, ['#42', 'APP-18']);
  assert.deepEqual(result.report.requirements[0].deliveryIssueReferences, ['#42', 'APP-18']);
  assert.deepEqual(result.report.requirements[0].verificationEvidence, ['docs/manual.md']);
  assert.equal(result.report.delivery.testSuite.outcome, 'success');
  assert.match(result.report.delivery.testSuite.scope, /do not prove each acceptance criterion/);
  assert.equal(result.report.delivery.runUrl, 'https://github.com/owner/repo/actions/runs/123');
  assert.equal(result.report.requirements[0].accepted, undefined);
});

test('contract links require exact declared operations and a fresh inventory hash', async () => {
  const root = await fixture();
  await registry(root, { capabilities: [{ id: 'feature', apiOperations: ['GET /items'] }], requirements: [] });
  const contract = 'docs/06-api-design/openapi/api.yaml';
  const contents = 'openapi: 3.1.0\n';
  await put(root, contract, contents);
  const link = { capabilityId: 'feature', sourceOperation: 'GET /items', contract, method: 'GET', path: '/items' };
  await put(root, 'docs/13-traceability/openapi-links.json', { links: [link] });
  let result = await inspectTraceability(root, {});
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /inventory unavailable/);
  const inventory = { contracts: [{ path: contract, sha256: createHash('sha256').update(contents).digest('hex'), operations: [{ method: 'get', path: '/items' }] }] };
  await put(root, '.traceability/openapi-inventory.json', inventory);
  result = await inspectTraceability(root, {});
  assert.equal(result.ok, true, result.errors.join('\n'));
  await put(root, contract, `${contents}info: {}\n`);
  result = await inspectTraceability(root, {});
  assert.match(result.errors.join('\n'), /inventory is stale/);
  await put(root, 'docs/13-traceability/openapi-links.json', { links: [{ ...link, sourceOperation: 'GET /other', path: '/other' }] });
  result = await inspectTraceability(root, {});
  assert.match(result.errors.join('\n'), /source operation is not declared/);
  assert.match(result.errors.join('\n'), /operation is absent/);
});

test('migration checking skips an empty registry and rejects an unselected runner', async () => {
  const root = await fixture();
  await policy(root);
  let result = await inspectMigrations(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.match(result.inventory.validation, /^SKIPPED/);
  assert.match(result.inventory.history, /^NOT RUN/);
  await put(root, 'database/migrations/001.sql', 'SELECT 1;\n');
  result = await inspectMigrations(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Select an engine and supported runner/);
  assert.match(result.errors.join('\n'), /isolated-database validation script/);
  assert.equal(result.inventory.validation, 'NOT RUN');
});

test('migration validator records successful, failed, and deliberately unrun checks', async () => {
  const root = await fixture();
  await policy(root, { engine: 'postgres', runner: 'custom', ciValidationScript: 'scripts/validate.mjs' });
  await put(root, 'database/migrations/001.sql', 'SELECT 1;\n');
  await put(root, 'scripts/validate.mjs', 'process.exitCode = 0;\n');
  let result = await inspectMigrations(root);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.match(result.inventory.validation, /^PASS/);
  result = await inspectMigrations(root, { runValidation: false });
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.inventory.validation, 'NOT RUN');
  await put(root, 'scripts/validate.mjs', 'process.exitCode = 7;\n');
  result = await inspectMigrations(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /validator failed.*7/);
  assert.equal(result.inventory.validation, 'NOT RUN');
});

test('Git base protects versioned migrations and allows Flyway repeatable changes', async () => {
  const root = await fixture();
  await policy(root, { engine: 'postgres', runner: 'flyway', ciValidationScript: 'scripts/validate.mjs' });
  await put(root, 'scripts/validate.mjs', 'process.exitCode = 0;\n');
  await put(root, 'database/migrations/V1__first.sql', 'SELECT 1;\n');
  await put(root, 'database/migrations/R__view.sql', 'SELECT 2;\n');
  git(root, 'init');
  git(root, 'config', 'user.name', 'Fixture');
  git(root, 'config', 'user.email', 'fixture@example.test');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'Migration baseline');
  const base = git(root, 'rev-parse', 'HEAD');
  await put(root, 'database/migrations/R__view.sql', 'SELECT 3;\n');
  await put(root, 'database/migrations/V2__second.sql', 'SELECT 4;\n');
  let result = await inspectMigrations(root, { base, runValidation: false });
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.inventory.files.length, 3);
  assert.match(result.inventory.history, /Checked against the supplied base commit/);
  await put(root, 'database/migrations/V1__first.sql', 'SELECT 9;\n');
  result = await inspectMigrations(root, { base, runValidation: false });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Previously committed versioned migration changed/);
  assert.doesNotMatch(result.errors.join('\n'), /R__view/);
});

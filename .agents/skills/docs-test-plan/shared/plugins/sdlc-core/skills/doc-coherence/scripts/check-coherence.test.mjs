// Fixture tests for check-coherence.ps1 and migrate-traceability.ps1.
// They need Windows PowerShell 5.1 or PowerShell 7; without either, every test is skipped with that reason.
// Fixtures live in throwaway folders under the OS temp directory.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const checker = path.join(here, 'check-coherence.ps1');
const migrator = path.join(here, 'migrate-traceability.ps1');
const shell = ['pwsh', 'powershell'].find((name) => spawnSync(name, ['-NoProfile', '-Command', 'exit 0'], { windowsHide: true }).status === 0);
const skip = shell ? false : 'PowerShell is not installed; NOT RUN';

function run(script, root, ...args) {
  const result = spawnSync(shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-RepoRoot', root, ...args], { cwd: root, encoding: 'utf8', windowsHide: true });
  return { status: result.status, out: `${result.stdout}\n${result.stderr}` };
}

async function put(root, relative, content) {
  const file = path.join(root, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
}

async function fixtureRoot() {
  return mkdtemp(path.join(os.tmpdir(), 'dev-brain-coherence-'));
}

const legacyRegistry = {
  app: { code: 'NPT', appId: null, objectPrefix: 'XXNPT', groupPrefix: 'NPT_' },
  artifacts: {
    prd: 'docs/NPT-MD050-Application-Design.md',
    schema: 'docs/NPT-schema-design.md',
    api: 'docs/reference/api.md',
    collection: 'docs/api/npt-postman-collection.json',
  },
  units: [{
    id: 'NPT-P07', screen: 'Leave Request', prdPage: 7, status: 'BUILT',
    access: { personas: ['EMPLOYEE'], groups: ['NPT_LEAVE_REQUEST'], accessType: 'M', isAdmin: false },
    tables: ['XXNPT_LEAVE_REQUEST_T', 'XXINT_EMPLOYEE_MASTER_T'],
    endpoints: ['POST /npt/leave/requests'],
    collectionRequests: ['Leave / Create request'],
    sourceFiles: ['src/LeaveRequestPage.tsx'],
  }],
};

async function legacyProject(root) {
  await put(root, 'docs/traceability.json', legacyRegistry);
  await put(root, 'docs/NPT-MD050-Application-Design.md', '# MD050\n\nPage 7 : Leave Request (NPT-P07)\n');
  await put(root, 'docs/NPT-schema-design.md', '# Schema\n\n| XXNPT_LEAVE_REQUEST_T | requests |\n');
  await put(root, 'docs/reference/api.md', '| POST | /npt/leave/requests | create |\n');
  await put(root, 'docs/api/npt-postman-collection.json', { item: [{ name: 'Leave', item: [{ name: 'Create request', request: {} }] }] });
  await put(root, 'src/LeaveRequestPage.tsx', 'export const Page = 1;\n');
}

test('legacy registry keeps its behavior', { skip }, async () => {
  const root = await fixtureRoot();
  try {
    await legacyProject(root);
    let result = run(checker, root);
    assert.equal(result.status, 0, result.out);
    assert.match(result.out, /COHERENCE: PASS/);
    await put(root, 'docs/reference/api.md', '| GET | /npt/leave | list |\n');
    result = run(checker, root);
    assert.equal(result.status, 1, result.out);
    assert.match(result.out, /API-MISSING/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('migration produces a schemaVersion 1 registry that passes the same document checks', { skip }, async () => {
  const root = await fixtureRoot();
  try {
    await legacyProject(root);
    let result = run(migrator, root);
    assert.equal(result.status, 0, result.out);
    assert.match(result.out, /GAP: requirements are empty/);
    const migrated = JSON.parse(await readFile(path.join(root, 'docs/13-traceability/traceability.json'), 'utf8'));
    assert.equal(migrated.schemaVersion, 1);
    assert.equal(migrated.capabilities[0].id, 'NPT-P07');
    assert.equal(migrated.capabilities[0].pageId, 'NPT-P07');
    assert.equal(migrated.capabilities[0].status, 'implemented');
    assert.deepEqual(migrated.capabilities[0].access.roles, ['EMPLOYEE']);
    assert.equal(migrated.capabilities[0].access.mode, 'modify');
    assert.deepEqual(migrated.capabilities[0].apiOperations, ['POST /npt/leave/requests']);
    assert.equal(migrated.documents.applicationDesign, 'docs/NPT-MD050-Application-Design.md');
    assert.equal(migrated.extensions['backend-oracle-ords'].objectPrefix, 'XXNPT');

    result = run(migrator, root);
    assert.equal(result.status, 2, 'the migration must never overwrite an existing registry');

    result = run(checker, root);
    assert.equal(result.status, 2, 'two registries are NOT RUN');
    assert.match(result.out, /Two registries found/);

    result = run(checker, root, '-Registry', path.join(root, 'docs/13-traceability/traceability.json'));
    assert.equal(result.status, 0, result.out);
    assert.match(result.out, /schemaVersion 1/);
    assert.match(result.out, /COHERENCE: PASS/);

    await rm(path.join(root, 'docs/traceability.json'));
    await put(root, 'docs/NPT-schema-design.md', '# Schema\n\n| XXNPT_LEAVE_REQUEST_T |\n| XXNPT_ORPHAN_T |\n');
    result = run(checker, root);
    assert.equal(result.status, 1, result.out);
    assert.match(result.out, /ORPHAN-TABLE/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('schemaVersion 1 registry from the React template passes and drift fails', { skip }, async () => {
  const root = await fixtureRoot();
  try {
    await put(root, 'src/app/router/router.tsx', 'export const router = 1;\n');
    await put(root, 'src/features/home/components/HomePage.tsx', 'export const Home = 1;\n');
    const registry = {
      schemaVersion: 1, project: 'Demo', status: 'scaffold', requirements: [],
      capabilities: [{ id: 'home', name: 'Home', route: '/', access: 'public', status: 'starter',
        sourceFiles: ['src/app/router/router.tsx', 'src/features/home/components/HomePage.tsx'],
        requirementIds: [], apiOperations: [], dataEntities: [], verificationEvidence: [] }],
    };
    await put(root, 'docs/13-traceability/traceability.json', registry);
    let result = run(checker, root);
    assert.equal(result.status, 0, result.out);
    assert.match(result.out, /0 requirement\(s\), 1 capability\(ies\)/);

    registry.requirements = [{ id: 'FR-1', capabilityIds: ['missing'] }, { id: 'FR-1' }];
    registry.capabilities[0].sourceFiles.push('../outside.ts');
    registry.capabilities[0].apiOperations = ['FETCH items'];
    await put(root, 'docs/13-traceability/traceability.json', registry);
    result = run(checker, root);
    assert.equal(result.status, 1, result.out);
    for (const code of ['ID-DUPLICATE', 'LINK-UNKNOWN', 'SOURCE-MISSING', 'OPERATION-INVALID']) assert.match(result.out, new RegExp(code));

    await put(root, 'docs/13-traceability/traceability.json', { schemaVersion: 1, requirements: [], capabilities: [], documents: {} });
    result = run(checker, root);
    assert.equal(result.status, 2, 'an empty registry is NOT RUN, not PASS');

    await put(root, 'docs/13-traceability/traceability.json', { ...registry, requirements: [], documents: { prd: 'docs/missing.md' } });
    result = run(checker, root);
    assert.equal(result.status, 2, 'a declared document that does not exist is NOT RUN');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('schemaVersion 1 document checks find missing requirement and page IDs', { skip }, async () => {
  const root = await fixtureRoot();
  try {
    await put(root, 'docs/01-product/APP-PRD.md', '| FR-1 | First |\n');
    await put(root, 'docs/02-application-design/APP-MD050.md', 'Page 1: Start (APP-P01)\n');
    await put(root, 'docs/06-api-design/APP-MD060.md', '| GET | /items | list |\nlistItems\n');
    await put(root, 'docs/10-testing/runs/RUN-1.md', '# Run\n');
    const registry = {
      schemaVersion: 1,
      documents: { prd: 'docs/01-product/APP-PRD.md', applicationDesign: 'docs/02-application-design/APP-MD050.md', apiDesign: 'docs/06-api-design/APP-MD060.md' },
      requirements: [{ id: 'FR-1', capabilityIds: ['start'], verificationEvidence: [{ path: 'docs/10-testing/runs/RUN-1.md', result: 'PASS' }] }],
      capabilities: [{ id: 'start', pageId: 'APP-P01', status: 'planned', requirementIds: ['FR-1'], apiOperations: ['GET /items', 'listItems'] }],
    };
    await put(root, 'docs/13-traceability/traceability.json', registry);
    let result = run(checker, root, '-Markdown');
    assert.equal(result.status, 0, result.out);
    const markdown = await readFile(path.join(root, 'docs/13-traceability/traceability.md'), 'utf8');
    assert.match(markdown, /`FR-1` \|  \| start \| docs\/10-testing\/runs\/RUN-1\.md \|/);

    registry.requirements.push({ id: 'FR-2' });
    registry.capabilities.push({ id: 'second', pageId: 'APP-P02', apiOperations: ['GET /items/{id}'] });
    await put(root, 'docs/13-traceability/traceability.json', registry);
    result = run(checker, root);
    assert.equal(result.status, 1, result.out);
    for (const code of ['PRD-MISSING', 'DESIGN-MISSING', 'API-MISSING']) assert.match(result.out, new RegExp(code));
  } finally { await rm(root, { recursive: true, force: true }); }
});

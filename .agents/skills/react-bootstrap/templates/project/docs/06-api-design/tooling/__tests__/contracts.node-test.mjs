import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import test from 'node:test';

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('contract inventory is published only after successful validation and type checks', () => {
  const parent = resolve(tmpdir());
  const root = mkdtempSync(join(parent, 'api-contract-test-'));
  const tooling = join(root, 'docs/06-api-design/tooling');
  const specs = join(root, 'docs/06-api-design/openapi');
  const inventory = join(root, '.traceability/openapi-inventory.json');
  const contract = join(specs, 'example.openapi.yaml');
  const invoke = (mode) => spawnSync(process.execPath, [join(tooling, 'contracts.mjs'), mode], { encoding: 'utf8' });
  try {
    mkdirSync(tooling, { recursive: true });
    mkdirSync(specs, { recursive: true });
    copyFileSync(join(source, 'contracts.mjs'), join(tooling, 'contracts.mjs'));
    const skipped = invoke('--check');
    assert.equal(skipped.status, 0);
    assert.match(skipped.stdout, /SKIPPED/);
    assert.equal(existsSync(inventory), false);
    const skippedDocs = invoke('--docs');
    assert.equal(skippedDocs.status, 0);
    assert.match(skippedDocs.stdout, /SKIPPED/);
    assert.equal(existsSync(join(root, 'dist/api-reference/index.html')), false);

    writeFileSync(contract, `openapi: 3.1.0\ninfo:\n  title: Example\n  version: 1.0.0\npaths:\n  /widgets:\n    get:\n      operationId: listWidgets\n      responses:\n        '200':\n          description: OK\n`);
    const missing = invoke('--check');
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Contract tooling is missing/);
    symlinkSync(join(source, 'node_modules'), join(tooling, 'node_modules'), 'junction');
    const generated = invoke('--generate');
    assert.equal(generated.status, 0, generated.stderr);
    const data = JSON.parse(readFileSync(inventory, 'utf8'));
    assert.deepEqual(data.contracts[0].operations, [{ method: 'get', path: '/widgets', operationId: 'listWidgets' }]);
    assert.equal(data.contracts[0].path, 'docs/06-api-design/openapi/example.openapi.yaml');
    assert.equal(data.contracts[0].sha256, createHash('sha256').update(readFileSync(contract)).digest('hex'));
    const first = readFileSync(inventory, 'utf8');
    const checked = invoke('--check');
    assert.equal(checked.status, 0, checked.stderr);
    assert.equal(readFileSync(inventory, 'utf8'), first);
    const docs = invoke('--docs');
    assert.equal(docs.status, 0, docs.stderr);
    const index = readFileSync(join(root, 'dist/api-reference/index.html'), 'utf8');
    assert.match(index, /only the available contracts/);
    assert.match(index, /contract-example.html/);
    assert.match(readFileSync(join(root, 'dist/api-reference/contract-example.html'), 'utf8'), /listWidgets/);

    writeFileSync(join(specs, 'generated/example.d.ts'), '// stale\n');
    assert.notEqual(invoke('--docs').status, 0);
    assert.equal(existsSync(inventory), false);
    assert.equal(existsSync(join(root, 'dist/api-reference/index.html')), false);
    writeFileSync(contract, 'openapi: invalid\n');
    assert.notEqual(invoke('--check').status, 0);
    assert.equal(existsSync(inventory), false);
  } finally {
    // Remove only the temporary fixture created directly under the system temp directory.
    assert.equal(dirname(root), parent);
    assert.match(root.slice(parent.length), /^[\\/]api-contract-test-/);
    rmSync(root, { recursive: true, force: true });
  }
});

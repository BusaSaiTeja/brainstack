// Independent lifecycle checks use small real projects and injected CLI processes.
// Run: node --test scripts/context.test.mjs
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { collectContextSnapshot, runContext } from '../templates/project/scripts/context.mjs';

const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'react-context-contract-'));
let fixtureNumber = 0;
after(() => console.log(`Context test fixtures retained at ${temporaryRoot}`));

async function put(root, relative, content) {
  const target = path.join(root, relative);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}

async function fixture(label) {
  const root = path.join(temporaryRoot, `${++fixtureNumber}-${label}`);
  await mkdir(root);
  await put(root, 'src/main.ts', 'export const application = "sample";\n');
  await put(root, 'docs/architecture.md', '# Architecture\n\nThe application entry point creates the composition root and shared services.\n');
  await put(root, 'package.json', '{"name":"sample-app","private":true,"type":"module"}\n');
  await put(root, 'llmwiki/index.md', '# Engineering map\n\nRead [Architecture](architecture.md), [Deployment](deployment.md), and [Conventions](conventions.md) before modifying this application.\n\nThese maintained documents route questions to the actual source and design authority.\n');
  await put(root, 'llmwiki/architecture.md', '# Runtime architecture\n\nThe [application entry](../src/main.ts) owns startup and composition. The [design](../docs/architecture.md) defines module boundaries and failure handling.\n');
  await put(root, 'llmwiki/deployment.md', '# Deployment\n\nThe [package manifest](../package.json) defines the application package. GAP: hosting selection requires a deployment decision and a verified release procedure.\n');
  await put(root, 'llmwiki/conventions.md', '# Conventions\n\nThe [runtime design](architecture.md) identifies source ownership. Keep source changes and design links consistent, then verify behavior before reporting completion.\n');
  return root;
}

function fakeTools(root, { missing = false, failBuild = false, malformedAst = false,
  emptyAst = false, emptyAstFiles = false, malformedStructural = false,
  reportedErrors = false, semanticPending = false, foreignSources = false,
  missingAstArtifact = false, missingStructuralArtifact = false, graphOverride } = {}) {
  const calls = [];
  const runTool = async (command, args, options) => {
    calls.push({ command, args: [...args], cwd: options.cwd });
    assert.equal(path.resolve(options.cwd), path.resolve(root), 'Every CLI must run in the project root');
    assert.ok(['code-review-graph', 'graphify'].includes(command), `Unexpected external tool ${command}`);
    if (command === 'code-review-graph') {
      assert.equal(options.env?.CRG_REPO_ROOT, root);
      assert.equal(options.env?.CRG_DATA_DIR, path.join(root, '.code-review-graph'));
      const repoArgument = args.indexOf('--repo');
      assert.ok(repoArgument >= 0, 'AST commands must select the actual repository explicitly');
      assert.equal(args[repoArgument + 1], root);
    } else assert.equal(options.env?.GRAPHIFY_OUT, path.join(root, 'graphify-out'));
    if (missing) return { status: null, stdout: '', stderr: '', error: Object.assign(new Error('not installed'), { code: 'ENOENT' }) };
    if (failBuild && args[0] !== 'status') return { status: 2, stdout: '', stderr: 'Deliberate build failure' };
    if (command === 'code-review-graph' && args[0] === 'status') {
      return { status: 0, stdout: `Nodes: ${emptyAst ? 0 : 2}\nEdges: 1\nFiles: ${emptyAstFiles ? 0 : 1}\n`, stderr: '' };
    }
    if (command === 'code-review-graph') {
      assert.ok(['build', 'update'].includes(args[0]), `Unexpected AST command ${args.join(' ')}`);
      const database = Buffer.alloc(4096);
      Buffer.from(malformedAst ? 'This is not SQLite' : 'SQLite format 3\0').copy(database);
      if (!missingAstArtifact) await put(root, '.code-review-graph/graph.db', database);
      return { status: 0, stdout: reportedErrors ? 'Graph updated: 2 nodes\nErrors: 1\n' : 'Graph updated: 2 nodes', stderr: '' };
    }
    assert.equal(args[0], 'update');
    assert.ok(args.includes('.'), 'Graphify must target the project root');
    if (!missingStructuralArtifact) await put(root, 'graphify-out/graph.json', malformedStructural
      ? '{"nodes":[],"links":[]}'
      : JSON.stringify(graphOverride ?? { nodes: [
        { id: 'entry', label: 'Application entry', source_file: foreignSources ? 'D:/another-project/src/main.ts' : 'src/main.ts' },
        { id: 'doc', label: 'Runtime design', source_file: foreignSources ? 'D:/another-project/docs/architecture.md' : 'docs/architecture.md' },
      ], links: [] }));
    if (semanticPending) await put(root, 'graphify-out/needs_update', 'Semantic update is pending.\n');
    return { status: 0, stdout: reportedErrors ? 'Graph updated: 2 nodes\nErrors: 1\n' : 'Graph updated: 2 nodes', stderr: '' };
  };
  return { runTool, calls };
}

function tier(result, name) {
  const value = result.tiers.find((item) => item.tier === name);
  assert.ok(value, `Missing tier ${name}`);
  return value;
}

test('setup builds both real artifact types from the project root and records readiness', async () => {
  const root = await fixture('setup');
  const tools = fakeTools(root);
  const result = await runContext({ root, mode: 'setup', runTool: tools.runTool });
  assert.equal(result.ready, true, JSON.stringify(result));
  assert.equal(result.exitCode, 0);
  for (const name of ['ast', 'structural', 'wiki']) assert.equal(tier(result, name).status, 'READY');
  assert.ok(tools.calls.some((call) => call.command === 'code-review-graph' && call.args[0] === 'build'));
  assert.ok(tools.calls.some((call) => call.command === 'code-review-graph' && call.args[0] === 'status'));
  assert.ok(tools.calls.some((call) => call.command === 'graphify' && call.args[0] === 'update'));
  const receipt = JSON.parse(await readFile(path.join(root, '.bootstrap/context-status.json'), 'utf8'));
  assert.equal(receipt.ready, true);
  assert.equal(receipt.source.fingerprint, result.source.fingerprint);
  assert.ok(result.source.fileCount > 0);
});

test('structural validation rejects duplicate IDs, unresolved edges, and failed sources', async () => {
  const nodes = [
    { id: 'entry', source_file: 'src/main.ts' },
    { id: 'doc', source_file: 'docs/architecture.md' },
  ];
  for (const graph of [
    { nodes: [...nodes, { id: 'entry', source_file: 'src/main.ts' }], links: [] },
    { nodes, links: [{ source: 'entry', target: 'absent' }] },
    { nodes, links: [], failed_sources: { 'src/broken.ts': 'Parse failed' } },
  ]) {
    const root = await fixture('broken-relationships');
    const result = await runContext({ root, mode: 'setup', runTool: fakeTools(root, { graphOverride: graph }).runTool });
    assert.equal(result.ready, false);
    assert.notEqual(tier(result, 'structural').status, 'READY');
  }
});

test('check is read-only and never invokes CLIs, including when context is missing', async () => {
  const root = await fixture('check-only');
  let calls = 0;
  const neverRun = async () => { calls += 1; throw new Error('A check must not execute any tool'); };
  const missing = await runContext({ root, mode: 'check', runTool: neverRun });
  assert.equal(missing.ready, false);
  assert.equal(missing.exitCode, 1);
  assert.equal(calls, 0);
  assert.ok(!(await readdir(root)).includes('.bootstrap'), 'Checking must not create a receipt');

  await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  const before = await readFile(path.join(root, '.bootstrap/context-status.json'));
  const ready = await runContext({ root, mode: 'check', runTool: neverRun });
  assert.equal(ready.ready, true, JSON.stringify(ready));
  assert.equal(calls, 0);
  assert.deepEqual(await readFile(path.join(root, '.bootstrap/context-status.json')), before);
});

test('missing CLIs report NOT RUN even when successful older artifacts remain', async () => {
  const root = await fixture('missing-tools');
  await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  const missing = await runContext({ root, mode: 'setup', runTool: fakeTools(root, { missing: true }).runTool });
  assert.equal(missing.ready, false);
  assert.equal(missing.exitCode, 1);
  assert.equal(tier(missing, 'ast').status, 'NOT RUN');
  assert.equal(tier(missing, 'structural').status, 'NOT RUN');
  const later = await runContext({ root, mode: 'check' });
  assert.equal(later.ready, false, 'An old graph cannot erase missing-tool evidence');
});

test('unrecorded graph leftovers cannot claim a successful context lifecycle', async () => {
  const root = await fixture('unrecorded-artifacts');
  const setup = await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  assert.equal(setup.ready, true);
  await unlink(path.join(root, '.bootstrap/context-status.json'));
  const result = await runContext({ root, mode: 'check' });
  assert.equal(result.ready, false);
  assert.equal(result.exitCode, 1);
  assert.notEqual(tier(result, 'ast').status, 'READY');
  assert.notEqual(tier(result, 'structural').status, 'READY');
});

test('failed refresh cannot reuse old graph success and remains failed at the next check', async () => {
  const root = await fixture('failed-refresh');
  await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  const failedTools = fakeTools(root, { failBuild: true });
  const result = await runContext({ root, mode: 'refresh', runTool: failedTools.runTool });
  assert.equal(result.ready, false);
  assert.equal(result.exitCode, 1);
  assert.equal(tier(result, 'ast').status, 'FAILED');
  assert.equal(tier(result, 'structural').status, 'FAILED');
  assert.ok(failedTools.calls.some((call) => call.command === 'code-review-graph' && ['build', 'update'].includes(call.args[0])));
  const later = await runContext({ root, mode: 'check' });
  assert.equal(later.ready, false, JSON.stringify(later));
  assert.notEqual(tier(later, 'ast').status, 'READY');
  assert.notEqual(tier(later, 'structural').status, 'READY');
});

test('successful processes still fail readiness for absent, malformed, or empty graph artifacts', async () => {
  for (const options of [{ missingAstArtifact: true }, { malformedAst: true }, { emptyAst: true },
    { emptyAstFiles: true }, { missingStructuralArtifact: true }, { malformedStructural: true }]) {
    const root = await fixture('invalid-build');
    const result = await runContext({ root, mode: 'setup', runTool: fakeTools(root, options).runTool });
    assert.equal(result.ready, false, JSON.stringify({ options, result }));
    assert.equal(result.exitCode, 1);
    const affected = options.malformedStructural || options.missingStructuralArtifact ? 'structural' : 'ast';
    assert.notEqual(tier(result, affected).status, 'READY');
  }
});

test('source changes during indexing prevent publishing a fresh readiness receipt', async () => {
  const root = await fixture('changed-during-build');
  const normalTools = fakeTools(root);
  const runTool = async (...args) => {
    const result = await normalTools.runTool(...args);
    if (args[0] === 'graphify') await put(root, 'src/main.ts', 'export const application = "mutate";\n');
    return result;
  };
  const result = await runContext({ root, mode: 'setup', runTool });
  assert.equal(result.ready, false);
  assert.equal(tier(result, 'ast').status, 'STALE');
  assert.equal(tier(result, 'structural').status, 'STALE');
});

test('source content changes make graphs stale even when the file timestamp is preserved', async () => {
  const root = await fixture('source-freshness');
  await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  const before = await collectContextSnapshot(root);
  const sourceStat = await stat(path.join(root, 'src/main.ts'));
  await put(root, 'src/main.ts', 'export const application = "mutate";\n');
  await utimes(path.join(root, 'src/main.ts'), sourceStat.atime, sourceStat.mtime);
  const afterChange = await collectContextSnapshot(root);
  assert.notEqual(afterChange.fingerprint, before.fingerprint);
  const result = await runContext({ root, mode: 'check' });
  assert.equal(result.ready, false);
  assert.equal(tier(result, 'ast').status, 'STALE');
  assert.equal(tier(result, 'structural').status, 'STALE');
  const refreshed = await runContext({ root, mode: 'refresh', runTool: fakeTools(root).runTool });
  assert.equal(refreshed.ready, true, JSON.stringify(refreshed));
});

test('documentation changes and graph mutations cannot retain an old READY receipt', async () => {
  const root = await fixture('docs-and-graphs');
  await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  await put(root, 'docs/architecture.md', '# Architecture\n\nThe application now has a different request boundary and lifecycle.\n');
  assert.equal((await runContext({ root, mode: 'check' })).ready, false);
  await runContext({ root, mode: 'refresh', runTool: fakeTools(root).runTool });
  await put(root, 'graphify-out/graph.json', JSON.stringify({ nodes: [
    { id: 'changed-entry', source_file: 'src/main.ts' },
    { id: 'changed-doc', source_file: 'docs/architecture.md' },
  ], links: [] }));
  const graphChange = await runContext({ root, mode: 'check' });
  assert.equal(graphChange.ready, false);
  assert.equal(tier(graphChange, 'structural').status, 'STALE');
});

test('reported CLI parse errors and pending semantic work cannot count as READY', async () => {
  const errorsRoot = await fixture('parse-errors');
  const errors = await runContext({ root: errorsRoot, mode: 'setup', runTool: fakeTools(errorsRoot, { reportedErrors: true }).runTool });
  assert.equal(errors.ready, false);
  assert.equal(tier(errors, 'ast').status, 'FAILED');
  assert.equal(tier(errors, 'structural').status, 'FAILED');
  const pendingRoot = await fixture('semantic-pending');
  const pending = await runContext({ root: pendingRoot, mode: 'setup', runTool: fakeTools(pendingRoot, { semanticPending: true }).runTool });
  assert.equal(pending.ready, false);
  assert.equal(tier(pending, 'structural').status, 'STALE');
});

test('a graph indexed from another repository cannot claim local source coverage', async () => {
  const root = await fixture('foreign-graph');
  const result = await runContext({ root, mode: 'setup', runTool: fakeTools(root, { foreignSources: true }).runTool });
  assert.equal(result.ready, false, JSON.stringify(result));
  assert.notEqual(tier(result, 'structural').status, 'READY');
});

test('missing, malformed, and disconnected wiki files prevent context readiness', async () => {
  const root = await fixture('wiki-validation');
  await unlink(path.join(root, 'llmwiki/deployment.md'));
  const missing = await runContext({ root, mode: 'setup', runTool: fakeTools(root).runTool });
  assert.equal(missing.ready, false);
  assert.notEqual(tier(missing, 'wiki').status, 'READY');
  await put(root, 'llmwiki/deployment.md', '# Deployment\n\nTODO\n');
  const stub = await runContext({ root, mode: 'refresh', runTool: fakeTools(root).runTool });
  assert.equal(stub.ready, false);
  assert.notEqual(tier(stub, 'wiki').status, 'READY');
  await put(root, 'llmwiki/deployment.md', '# Deployment\n\nRead the [release runbook](../docs/missing-runbook.md) for the actual environment setup, release commands, health verification, and recovery process.\n');
  const brokenLink = await runContext({ root, mode: 'refresh', runTool: fakeTools(root).runTool });
  assert.equal(brokenLink.ready, false);
  assert.notEqual(tier(brokenLink, 'wiki').status, 'READY');
});

test('snapshot tracks source paths and configuration but excludes private and generated files', async () => {
  const root = await fixture('snapshot');
  const baseline = await collectContextSnapshot(root);
  assert.deepEqual(await collectContextSnapshot(root), baseline, 'Snapshot must be deterministic');
  for (const file of ['.env', '.env.local', '.deploy.env', '.bootstrap/context-status.json',
    'node_modules/dependency/index.js', 'dist/bundle.js', '.code-review-graph/graph.db',
    'graphify-out/graph.json', 'graphify-out/cache/item.json', '.traceability/report.json']) {
    await put(root, file, 'private or generated data');
  }
  assert.deepEqual(await collectContextSnapshot(root), baseline, 'Ignored data must not invalidate context');
  await put(root, 'package.json', '{"name":"changed-app","private":true,"type":"module"}\n');
  const configured = await collectContextSnapshot(root);
  assert.notEqual(configured.fingerprint, baseline.fingerprint);
  await rename(path.join(root, 'src/main.ts'), path.join(root, 'src/entry.ts'));
  assert.notEqual((await collectContextSnapshot(root)).fingerprint, configured.fingerprint, 'Renaming a source changes relationships');
});

// Exercise observable generator behavior with the actual templates and isolated output directories.
// Run: node --test scripts/scaffold.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, readdir, symlink, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPlan, generate, renderTree } from './scaffold.mjs';

const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'react-bootstrap-contract-'));
let counter = 0;

after(() => console.log(`Generator test fixtures retained at ${temporaryRoot}`));

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function fixture(label) {
  const output = path.join(temporaryRoot, `${++counter}-${label}`);
  const result = await generate({ name: 'sample-app', out: output });
  return { output, result };
}

function runNode(output, script, ...args) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: output,
    encoding: 'utf8',
    timeout: 15_000,
    windowsHide: true,
  });
}

function assertNoMetadata(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    assert.notEqual(key, '//', 'Template comment metadata leaked into package.json');
    assert.ok(!key.startsWith('_comment'), `Metadata key leaked: ${key}`);
    assertNoMetadata(child);
  }
}

test('generates the documented project foundation and a complete file manifest', async () => {
  const { output, result } = await fixture('foundation');
  const expectedFiles = [
    'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CODEX.md', 'README.md',
    'package.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json',
    'vite.config.ts', 'eslint.config.js', 'Dockerfile',
    '.github/workflows/ci.yml', '.mcp.example.json', '.vscode/extensions.json',
    'src/main.tsx', 'src/app/router/router.tsx',
    'src/features/home/components/HomePage.tsx',
    'src/shared/api/query-keys.ts', 'src/shared/ui/PermissionGate.tsx',
    'src/styles/tokens.css', 'docs/README.md', 'docs/SDLC-Workflow.md', 'llmwiki/index.md',
    '.bootstrap/files.json', 'docs/03-architecture/project-structure.md',
  ];
  for (const relative of expectedFiles) assert.ok(await exists(path.join(output, relative)), relative);

  const documentationDirectories = (await readdir(path.join(output, 'docs'), { withFileTypes: true }))
    .filter((item) => item.isDirectory()).map((item) => item.name);
  for (let stage = 1; stage <= 13; stage += 1) {
    const prefix = `${String(stage).padStart(2, '0')}-`;
    assert.ok(documentationDirectories.some((directory) => directory.startsWith(prefix)), `Missing documentation stage ${prefix}`);
  }
  for (const directory of ['04-decisions', '05-security', '10-testing', '13-traceability']) {
    assert.ok(documentationDirectories.includes(directory), `Missing documentation directory ${directory}`);
  }
  for (const legacy of ['decisions', 'security', 'testing']) {
    assert.ok(!documentationDirectories.includes(legacy), `Unexpected duplicate directory ${legacy}`);
  }
  for (const directory of ['.agents', '.claude', '.codex', '.gemini', '.planning',
    '.code-review-graph', 'graphify-out', 'database', 'postman', 'explanations']) {
    assert.ok(await exists(path.join(output, directory)), `Missing ${directory}`);
  }

  const manifest = JSON.parse(await readFile(path.join(output, '.bootstrap/files.json'), 'utf8'));
  assert.equal(manifest.projectName, 'sample-app');
  assert.deepEqual(manifest.files, result.files);
  assert.equal(new Set(manifest.files).size, manifest.files.length);
  for (const relative of manifest.files) {
    const content = await readFile(path.join(output, relative), 'utf8');
    assert.ok(!content.includes('{{PROJECT_NAME}}'), `Unhydrated name in ${relative}`);
    assert.ok(!/(?:D:\\madhan|D:\/madhan|Nalsoft|NPT-P\d+|XXNPT_|IDCS)/i.test(content), `Project-specific content in ${relative}`);
    if (/\.test\.tsx?$/.test(relative)) assert.ok(relative.includes('/__tests__/'), relative);
  }
  assert.ok(!await exists(path.join(output, '.code-review-graph/graph.db')), 'Do not fabricate an AST graph');
  assert.ok(!await exists(path.join(output, 'graphify-out/graph.json')), 'Do not fabricate a structural graph');
  assert.ok(!await exists(path.join(output, 'node_modules')), 'Generation must not install dependencies');
});

test('emits a canonical AGENTS.md with derived rule files and valid package metadata without fake sign-in credentials', async () => {
  const { output } = await fixture('rules-and-package');
  const read = (name) => readFile(path.join(output, name), 'utf8');
  const agents = await read('AGENTS.md');
  const advisorStart = agents.indexOf('## ADVISOR BEHAVIOR PROTOCOL (CRITICAL)');
  const advisorEnd = agents.indexOf('\n## Project Overview');
  assert.ok(advisorStart !== -1 && advisorEnd > advisorStart, 'AGENTS.md carries the advisor protocol before the overview');
  const advisor = agents.slice(advisorStart, advisorEnd).trimEnd();
  assert.match(agents, /<!-- brain:global:start -->/);
  assert.match(agents, /<!-- brain:profiles:end -->/);
  assert.match(await read('CLAUDE.md'), /^@AGENTS\.md$/m);
  for (const redirect of ['CLAUDE.md', 'CODEX.md']) {
    const text = await read(redirect);
    assert.match(text, /\[AGENTS\.md\]\(\.\/AGENTS\.md\)/, redirect);
    assert.ok(!text.includes('## ADVISOR'), `${redirect} must redirect, not duplicate rules`);
  }
  const gemini = await read('GEMINI.md');
  assert.ok(!gemini.includes(advisor), 'GEMINI.md redirects without copied policy');
  assert.match(gemini, /^@\.\/AGENTS\.md$/m);
  assert.match(gemini, /\[AGENTS\.md\]\(\.\/AGENTS\.md\)/);
  assert.ok(!gemini.includes('## Project Overview'), 'GEMINI.md must not duplicate project sections');
  const packageJson = JSON.parse(await readFile(path.join(output, 'package.json'), 'utf8'));
  assert.equal(packageJson.name, 'sample-app');
  assert.equal(packageJson.private, true);
  assert.equal(packageJson.type, 'module');
  assertNoMetadata(packageJson);
  assert.ok(packageJson.devDependencies['@types/node']);
  for (const command of ['typecheck', 'lint', 'test', 'build', 'check', 'check:rules', 'check:tokens', 'check:structure']) {
    assert.equal(typeof packageJson.scripts[command], 'string', command);
  }
  const login = await readFile(path.join(output, 'src/features/auth/components/LoginPage.tsx'), 'utf8');
  assert.doesNotMatch(login, /(?:accessToken|refreshToken|token)\s*:\s*['"][^'"]+['"]/i);
  assert.doesNotMatch(login, /fakeLogin|dummy-token|demo-token|mock-jwt/);
});

test('reruns identically and rejects conflicts before creating any missing file', async () => {
  const { output, result } = await fixture('collision');
  const repeated = await generate({ name: 'sample-app', out: output });
  assert.equal(repeated.created, 0);
  assert.equal(repeated.unchanged, result.files.length);

  const changedPath = path.join(output, 'README.md');
  const authoredContent = 'User-authored content must survive.\n';
  await writeFile(changedPath, authoredContent);
  const absentPath = path.join(output, 'src/shared/api/query-keys.ts');
  await unlink(absentPath);
  const unrelatedPath = path.join(output, 'notes-from-user.txt');
  await writeFile(unrelatedPath, 'Preserve unrelated files.\n');

  await assert.rejects(generate({ name: 'sample-app', out: output }), /Conflicts; no files written:[\s\S]*README\.md/);
  assert.equal(await readFile(changedPath, 'utf8'), authoredContent);
  assert.equal(await readFile(unrelatedPath, 'utf8'), 'Preserve unrelated files.\n');
  assert.ok(!await exists(absentPath), 'Preflight must abort before filling any missing file');
});

test('dry-run reports the plan without creating an output directory', async () => {
  const output = path.join(temporaryRoot, `${++counter}-dry-run`, 'new-project');
  const result = await generate({ name: 'sample-app', out: output, dryRun: true });
  assert.equal(result.dryRun, true);
  assert.equal(result.created, result.files.length);
  assert.ok(!await exists(output));
  assert.ok(!await exists(path.dirname(output)));
});

test('Storybook is an opt-in profile with complete metadata and collision protection', async () => {
  const base = await buildPlan('sample-app');
  const profile = await buildPlan('sample-app', { withStorybook: true });
  const basePackage = JSON.parse(base.get('package.json'));
  const profilePackage = JSON.parse(profile.get('package.json'));
  const profileFiles = ['.storybook/main.ts', '.storybook/preview.ts', 'src/shared/ui/Button.stories.tsx'];
  for (const file of profileFiles) {
    assert.ok(!base.has(file), `Default project must omit ${file}`);
    assert.ok(profile.has(file), `Profile must include ${file}`);
  }
  assert.ok(!basePackage.devDependencies.storybook);
  assert.equal(profilePackage.devDependencies.storybook, '10.6.6');
  assert.equal(profilePackage.scripts['storybook:build'], 'storybook build -o dist/storybook');
  const manifest = JSON.parse(profile.get('.bootstrap/files.json'));
  assert.deepEqual(manifest.profiles, ['storybook']);
  for (const file of profileFiles) assert.ok(manifest.files.includes(file));

  const output = path.join(temporaryRoot, `${++counter}-storybook`);
  await generate({ name: 'sample-app', out: output, withStorybook: true });
  const repeated = await generate({ name: 'sample-app', out: output, withStorybook: true });
  assert.equal(repeated.created, 0);
  const { collectContextSnapshot } = await import(pathToFileURL(path.join(output, 'scripts/context.mjs')).href);
  const before = await collectContextSnapshot(output);
  await writeFile(path.join(output, '.storybook/main.ts'), 'User-authored configuration.\n');
  const after = await collectContextSnapshot(output);
  assert.notEqual(after.fingerprint, before.fingerprint, 'Storybook configuration must affect context freshness');
  await unlink(path.join(output, 'src/shared/ui/Button.stories.tsx'));
  await assert.rejects(generate({ name: 'sample-app', out: output, withStorybook: true }), /Conflicts; no files written:[\s\S]*\.storybook\/main\.ts/);
  assert.ok(!await exists(path.join(output, 'src/shared/ui/Button.stories.tsx')));

  const script = fileURLToPath(new URL('./scaffold.mjs', import.meta.url));
  const tree = runNode(output, script, '--name', 'sample-app', '--tree', '--with-storybook');
  assert.equal(tree.status, 0, tree.stderr);
  assert.match(tree.stdout, /\.storybook\//);
  assert.match(tree.stdout, /Button\.stories\.tsx/);
});

test('rejects generation inside the skill directory before considering a write', async () => {
  const skillDirectory = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
  for (const output of [skillDirectory, path.join(skillDirectory, 'generated-probe')]) {
    await assert.rejects(generate({ name: 'sample-app', out: output, dryRun: true }), /outside the skill directory/i);
  }
});

test('rejects output through a directory symlink or Windows junction', async () => {
  const output = path.join(temporaryRoot, `${++counter}-link-output`);
  const outside = path.join(temporaryRoot, `${counter}-link-target`);
  await mkdir(output);
  await mkdir(outside);
  await symlink(outside, path.join(output, 'docs'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(generate({ name: 'sample-app', out: output }), /symlink/i);
  assert.deepEqual(await readdir(outside), [], 'The link target must receive no output');
  assert.ok(!await exists(path.join(output, 'package.json')), 'Reject links before writing other files');
});

test('rule checker detects drift and synchronizes only on explicit request', async () => {
  const { output } = await fixture('rule-check');
  assert.equal(runNode(output, 'scripts/agent-rules.mjs', '--check').status, 0);
  const gemini = path.join(output, 'GEMINI.md');
  const generated = await readFile(gemini, 'utf8');
  await writeFile(gemini, 'Changed independently.\n');
  const detected = runNode(output, 'scripts/agent-rules.mjs', '--check');
  assert.equal(detected.status, 1);
  assert.match(detected.stderr, /GEMINI\.md/);
  assert.equal(await readFile(gemini, 'utf8'), 'Changed independently.\n', 'Checking must not silently synchronize');
  assert.equal(runNode(output, 'scripts/agent-rules.mjs', '--sync').status, 0);
  assert.equal(await readFile(gemini, 'utf8'), generated, 'Sync reproduces the generated GEMINI.md exactly');
  assert.equal(runNode(output, 'scripts/agent-rules.mjs', '--check').status, 0);

  // Policy edits never propagate into wrappers. Pinned block drift is checked by Dev Brain.
  const agents = path.join(output, 'AGENTS.md');
  const canonical = await readFile(agents, 'utf8');
  await writeFile(agents, canonical.replace('3. Banned phrases:', '3. Banned phrases (edited):'));
  const advisorDrift = runNode(output, 'scripts/agent-rules.mjs', '--check');
  assert.equal(advisorDrift.status, 0);
  assert.equal(runNode(output, 'scripts/agent-rules.mjs', '--sync').status, 0);
  assert.equal(await readFile(gemini, 'utf8'), generated);
  assert.equal(runNode(output, 'scripts/agent-rules.mjs', '--check').status, 0);
});

test('token checker accepts semantic tokens and rejects a raw feature color', async () => {
  const { output } = await fixture('token-check');
  const component = path.join(output, 'src/features/home/components/TokenAuditProbe.tsx');
  await writeFile(component, 'export const className = "bg-surface text-fg";\n');
  const clean = runNode(output, 'scripts/check-tokens.mjs');
  assert.equal(clean.status, 0, clean.stderr);
  await writeFile(component, 'export const className = "bg-[#ab23ff] text-fg";\n');
  const rejected = runNode(output, 'scripts/check-tokens.mjs');
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /TokenAuditProbe\.tsx/);
});

test('rejects invalid names and renders a stable tree without writing files', async () => {
  for (const name of ['../escape', 'UpperCase', 'two words', '', 'bad/name']) {
    await assert.rejects(buildPlan(name), /lowercase package name/);
  }
  const tree = renderTree(['src/app/App.tsx', '.github/workflows/ci.yml', 'README.md'], 'sample-app');
  assert.equal(tree, renderTree(['README.md', '.github/workflows/ci.yml', 'src/app/App.tsx'], 'sample-app'));
  for (const entry of ['sample-app/', '.github/', 'workflows/', 'ci.yml', 'src/', 'app/', 'App.tsx', 'README.md']) {
    assert.ok(tree.includes(entry), entry);
  }
});

// Prove the gate cannot report success for skipped, missing, or uncovered checks.
// Run: node --test plugins/react-sdlc/skills/react-verify/scripts/gate.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { analyzeNextMode, decideVerdict, runGate } from './gate.mjs';
import { collectChangeManifest, parseNameStatus } from './change-manifest.mjs';

const scripts = path.dirname(fileURLToPath(import.meta.url));
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'react-verify-gate-'));
let counter = 0;

async function directory(label) {
  const dir = path.join(temporaryRoot, `${++counter}-${label}`);
  await mkdir(dir, { recursive: true });
  return dir;
}

async function put(root, relative, content = '') {
  const file = path.join(root, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
}

function git(root, ...args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout.trim();
}

/** A committed Vite-shaped project with resolvable tool bins; tools are faked through `exec`. */
async function viteProject(label, { eslintConfig = true, typecheckScript = true } = {}) {
  const root = await directory(label);
  await put(root, 'package.json', { name: 'probe', private: true, scripts: typecheckScript ? { typecheck: 'tsc --noEmit' } : {} });
  await put(root, 'tsconfig.json', '{}');
  if (eslintConfig) await put(root, 'eslint.config.js', 'export default [];\n');
  await put(root, 'node_modules/typescript/package.json', { name: 'typescript', bin: { tsc: './bin/tsc' } });
  await put(root, 'node_modules/typescript/bin/tsc', '');
  await put(root, 'node_modules/eslint/package.json', { name: 'eslint', bin: { eslint: './bin/eslint.js' } });
  await put(root, 'node_modules/eslint/bin/eslint.js', '');
  await put(root, '.gitignore', 'node_modules/\n');
  await put(root, 'src/app/App.tsx', 'export const App = 1;\n');
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 'gate-test@example.invalid');
  git(root, 'config', 'user.name', 'gate-test');
  git(root, 'config', 'core.autocrlf', 'false');
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'baseline');
  return root;
}

function fakeExec(statusFor = () => 0) {
  const calls = [];
  const exec = (file, args) => {
    calls.push([file, ...args].join(' '));
    return { status: statusFor(file, args), output: '' };
  };
  return { exec, calls };
}

async function gate(cwd, options = {}) {
  const lines = [];
  const result = await runGate({ cwd, log: (line) => lines.push(line), ...options });
  return { ...result, text: lines.join('\n') };
}

const row = (check, result, extra = {}) => ({ check, result, exitCode: result === 'PASS' ? 0 : 'n/a', scope: 'required', ...extra });

test('verdict passes only when every required check passed or is justified as not applicable', () => {
  assert.equal(decideVerdict([row('typecheck', 'PASS'), row('lint', 'PASS')]).verdict, 'GATE-PASS');
  assert.equal(decideVerdict([row('typecheck', 'PASS'), row('lint', 'NOT APPLICABLE', { reason: 'no lintable files' })]).exitCode, 0);
  const incomplete = decideVerdict([row('typecheck', 'PASS'), row('lint', 'NOT RUN', { reason: 'eslint missing' })]);
  assert.deepEqual([incomplete.verdict, incomplete.exitCode, incomplete.checks], ['GATE-INCOMPLETE', 2, ['lint']]);
  assert.equal(decideVerdict([row('typecheck', 'NOT RUN'), row('lint', 'NOT RUN')]).exitCode, 2, 'both checks NOT RUN is the original false pass');
  assert.equal(decideVerdict([row('typecheck', 'FAIL', { exitCode: 2 }), row('lint', 'NOT RUN')]).verdict, 'GATE-FAIL');
  assert.equal(decideVerdict([row('lint', 'NOT APPLICABLE')]).verdict, 'GATE-INCOMPLETE', 'NOT APPLICABLE needs a reason');
  assert.equal(decideVerdict([row('lint', 'PASS', { exitCode: 3 })]).verdict, 'GATE-INCOMPLETE', 'PASS needs exit code 0');
  assert.equal(decideVerdict([row('lint', 'SKIPPED')]).verdict, 'GATE-INCOMPLETE', 'unknown states fail closed');
  assert.equal(decideVerdict([]).verdict, 'GATE-INCOMPLETE', 'no checks cannot pass');
  assert.equal(decideVerdict([row('typecheck', 'PASS'), { ...row('hydration', 'NOT RUN'), scope: 'release' }]).verdict, 'GATE-PASS');
});

test('an empty directory reports every required check NOT RUN and exits nonzero', async () => {
  const result = await gate(await directory('empty'));
  assert.equal(result.verdict, 'GATE-INCOMPLETE');
  assert.equal(result.exitCode, 2);
  for (const check of ['change-manifest', 'typecheck', 'lint']) {
    assert.match(result.text, new RegExp(`\\| ${check} \\|.*\\| NOT RUN \\|`), check);
  }
  assert.doesNotMatch(result.text, /^GATE-PASS$/m);
});

test('a passing typecheck with lint NOT RUN is incomplete, not a pass', async () => {
  const root = await viteProject('no-eslint-config', { eslintConfig: false });
  await put(root, 'src/app/App.tsx', 'export const App = 2;\n');
  const { exec } = fakeExec();
  const result = await gate(root, { exec });
  assert.equal(result.rows.find((item) => item.check === 'typecheck').result, 'PASS');
  assert.equal(result.rows.find((item) => item.check === 'lint').result, 'NOT RUN');
  assert.equal(result.verdict, 'GATE-INCOMPLETE');
  assert.match(result.text, /^GATE-INCOMPLETE: lint$/m);
});

test('missing dependencies leave typecheck NOT RUN instead of running a downloaded tool', async () => {
  const root = await viteProject('no-modules', { typecheckScript: false });
  await rm(path.join(root, 'node_modules'), { recursive: true });
  await put(root, 'src/app/App.tsx', 'export const App = 3;\n');
  const { exec, calls } = fakeExec();
  const result = await gate(root, { exec });
  assert.deepEqual(calls, []);
  assert.equal(result.exitCode, 2);
  assert.match(result.text, /typecheck \(required\): typescript is not installed/);
});

test('the change manifest puts untracked, renamed, and deleted files in scope and lints new files', async () => {
  const root = await viteProject('manifest');
  await put(root, 'src/features/orders/components/OrderList.tsx', 'export const OrderList = 1;\n');
  await put(root, 'src/shared/lib/old.ts', 'export const old = 1;\n');
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'more');
  await put(root, 'src/features/orders/components/NewPanel.tsx', 'export const NewPanel = 1;\n');
  await rename(path.join(root, 'src/shared/lib/old.ts'), path.join(root, 'src/shared/lib/renamed.ts'));
  git(root, 'add', '-A', 'src/shared/lib');
  await rm(path.join(root, 'src/features/orders/components/OrderList.tsx'));

  const collected = await collectChangeManifest({ cwd: root });
  assert.equal(collected.ok, true);
  const byPath = Object.fromEntries(collected.manifest.files.map((file) => [file.path, file]));
  assert.equal(byPath['src/features/orders/components/NewPanel.tsx'].untracked, true);
  assert.equal(byPath['src/shared/lib/renamed.ts'].status, 'renamed');
  assert.equal(byPath['src/shared/lib/renamed.ts'].from, 'src/shared/lib/old.ts');
  assert.equal(byPath['src/features/orders/components/OrderList.tsx'].status, 'deleted');

  const { exec, calls } = fakeExec();
  const result = await gate(root, { exec });
  assert.equal(result.verdict, 'GATE-PASS');
  const lint = calls.find((call) => call.includes('eslint.js'));
  assert.match(lint, /NewPanel\.tsx/, 'an untracked file must be linted');
  assert.match(lint, /renamed\.ts/);
  assert.doesNotMatch(lint, /OrderList\.tsx/, 'a deleted file cannot be linted');

  await put(root, 'src/features/orders/components/NewPanel.tsx', 'export const NewPanel = 2;\n');
  const changed = await collectChangeManifest({ cwd: root });
  assert.notEqual(changed.manifest.fingerprint, collected.manifest.fingerprint, 'content edits change the fingerprint');
});

test('an explicit path list cannot drop a changed file from lint scope', async () => {
  const root = await viteProject('explicit');
  await put(root, 'src/app/Extra.tsx', 'export const Extra = 1;\n');
  await put(root, 'src/app/App.tsx', 'export const App = 4;\n');
  const { exec, calls } = fakeExec();
  const result = await gate(root, { exec, diffPaths: ['src/app/App.tsx'] });
  assert.match(calls.find((call) => call.includes('eslint.js')), /Extra\.tsx/);
  assert.match(result.text, /explicit path list omitted: src\/app\/Extra\.tsx/);
});

test('documentation-only changes make lint NOT APPLICABLE with a recorded reason', async () => {
  const root = await viteProject('docs-only');
  await put(root, 'README.md', '# Notes\n');
  const { exec } = fakeExec();
  const result = await gate(root, { exec });
  assert.equal(result.rows.find((item) => item.check === 'lint').result, 'NOT APPLICABLE');
  assert.match(result.text, /lint \(required\): the change manifest lists 1 file\(s\)/);
  assert.equal(result.verdict, 'GATE-PASS');
});

test('a failing command produces GATE-FAIL with exit code 1', async () => {
  const root = await viteProject('lint-fails');
  await put(root, 'src/app/App.tsx', 'export const App = 5;\n');
  const { exec } = fakeExec((file, args) => (args.some((arg) => arg.includes('eslint.js')) ? 1 : 0));
  const result = await gate(root, { exec });
  assert.deepEqual([result.verdict, result.exitCode], ['GATE-FAIL', 1]);
});

test('Git unavailability is NOT RUN, never an empty change list', async () => {
  const root = await directory('not-a-repo');
  const collected = await collectChangeManifest({ cwd: root });
  assert.equal(collected.ok, false);
  assert.deepEqual(parseNameStatus('R100\0a.ts\0b.ts\0M\0c.ts\0'), [
    { path: 'b.ts', status: 'renamed', from: 'a.ts' }, { path: 'c.ts', status: 'modified' },
  ]);
});

test('Next.js scripts must match the declared hosting mode', () => {
  const exportConfig = "export default { output: 'export' };";
  const standalone = "const config = { output: \"standalone\" };\nexport default config;";
  const findings = (hostingMode, configText, scripts) => analyzeNextMode({ hostingMode, configText, scripts }).findings;
  assert.deepEqual(findings('static-export', exportConfig, { build: 'next build', start: 'node scripts/serve-static.mjs out' }), []);
  assert.match(findings('static-export', exportConfig, { build: 'next build', start: 'next start' }).join('\n'), /does not serve a static export/);
  assert.match(findings('static-export', 'export default {};', { build: 'next build' }).join('\n'), /requires output: "export"/);
  assert.deepEqual(findings('node-server', standalone, { build: 'next build', start: 'node .next/standalone/server.js' }), []);
  assert.match(findings('node-server', standalone, { build: 'next build', start: 'next start' }).join('\n'), /node \.next\/standalone\/server\.js/);
  assert.match(findings('node-server', exportConfig, { build: 'next build', start: 'next start' }).join('\n'), /cannot use output: "export"/);
  assert.deepEqual(findings('node-server', 'export default {};', { build: 'next build', start: 'next start' }), []);
  assert.match(findings(undefined, exportConfig, { build: 'next build' }).join('\n'), /hostingMode must be/);
  assert.match(findings('static-export', exportConfig, { build: 'next build && next export' }).join('\n'), /next export/);
  assert.match(findings('node-server', null, { build: 'next build', start: 'next start' }).join('\n'), /next\.config/);
});

test('a Next.js project without a test script is incomplete and lists browser checks as NOT RUN', async () => {
  const root = await directory('nextjs');
  await put(root, 'package.json', { name: 'site', private: true, dependencies: { next: '0.0.0' },
    scripts: { build: 'next build', start: 'node scripts/serve-static.mjs out', typecheck: 'tsc --noEmit', lint: 'eslint .' } });
  await put(root, 'next.config.mjs', "export default { output: 'export' };\n");
  await put(root, '.bootstrap/files.json', { framework: 'nextjs', hostingMode: 'static-export' });
  await put(root, 'node_modules/.keep');
  await put(root, 'out/index.html', '<!doctype html>');
  const { exec } = fakeExec();
  const result = await gate(root, { exec, manifest: { ok: true, manifest: { files: [], counts: {}, fingerprint: 'sha256:none', root } } });
  assert.equal(result.rows.find((item) => item.check === 'mode-scripts').result, 'PASS');
  assert.equal(result.rows.find((item) => item.check === 'build').result, 'PASS');
  assert.equal(result.rows.find((item) => item.check === 'test').result, 'NOT RUN');
  assert.equal(result.verdict, 'GATE-INCOMPLETE');
  assert.match(result.text, /RELEASE-CHECKS-NOT-RUN: hydration, direct-routes/);
});

function findExecutable(candidates) {
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['-c', 'exit 0'], { windowsHide: true, encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return null;
}

test('gate.ps1 propagates GATE-INCOMPLETE for required checks that did not run', async (t) => {
  const shell = ['pwsh', 'powershell'].find((name) => {
    const probe = spawnSync(name, ['-NoProfile', '-Command', 'exit 0'], { windowsHide: true });
    return !probe.error && probe.status === 0;
  });
  if (!shell) return t.skip('NOT RUN: neither pwsh nor powershell is on PATH');
  const cwd = await directory('ps1');
  const result = spawnSync(shell, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(scripts, 'gate.ps1')],
    { cwd, encoding: 'utf8', windowsHide: true, timeout: 60_000 });
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stdout, /GATE-INCOMPLETE/);
  assert.doesNotMatch(result.stdout, /^GATE-PASS/m);
});

test('gate.sh propagates GATE-INCOMPLETE for required checks that did not run', async (t) => {
  const shell = findExecutable(['sh', 'bash']);
  if (!shell) return t.skip('NOT RUN: no POSIX shell is on PATH');
  const cwd = await directory('sh');
  const script = path.join(scripts, 'gate.sh').split(path.sep).join('/');
  const result = spawnSync(shell, [script], { cwd, encoding: 'utf8', windowsHide: true, timeout: 60_000 });
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stdout, /GATE-INCOMPLETE/);
  assert.doesNotMatch(result.stdout, /^GATE-PASS/m);
});

test('gate.mjs exits 2 from the command line when nothing can run', async () => {
  const cwd = await directory('cli');
  const result = spawnSync(process.execPath, [path.join(scripts, 'gate.mjs')], { cwd, encoding: 'utf8', windowsHide: true, timeout: 60_000 });
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stdout, /^GATE-INCOMPLETE: change-manifest, typecheck, lint$/m);
});

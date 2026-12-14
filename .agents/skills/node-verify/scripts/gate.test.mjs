// Prove node-verify gate cannot report PASS for unexecuted, uncovered, or broken checks.
// Run: node --test plugins/node-sdlc/skills/node-verify/scripts/gate.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { decideVerdict, runGate } from './gate.mjs';

const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'node-verify-gate-'));
after(async () => { await rm(temporaryRoot, { recursive: true, force: true }); });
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

async function nodeServiceProject(label, { dependencies = {}, withModules = false, withCheck = true } = {}) {
  const root = await directory(label);
  await put(root, 'package.json', {
    name: 'probe-service',
    private: true,
    type: 'module',
    scripts: withCheck ? { check: 'node --check src/main.js && node --test' } : {},
    dependencies,
  });
  await put(root, '.gitignore', 'node_modules/\n');
  await put(root, 'src/main.js', 'export const ok = true;\n');
  await put(root, 'test/ok.test.js', "import test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('ok', () => assert.equal(1, 1));\n");
  if (withModules) await put(root, 'node_modules/.keep', '');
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

test('decideVerdict requires every required row to pass or have an explained NOT APPLICABLE', () => {
  assert.equal(decideVerdict([
    { check: 'syntax', result: 'PASS', exitCode: 0, scope: 'required' },
    { check: 'test', result: 'PASS', exitCode: 0, scope: 'required' },
    { check: 'lint', result: 'NOT APPLICABLE', reason: 'no eslint', scope: 'required' },
    { check: 'live-integration', result: 'NOT RUN', reason: 'release scope', scope: 'release' },
  ]).verdict, 'GATE-PASS');

  assert.equal(decideVerdict([
    { check: 'syntax', result: 'PASS', exitCode: 0, scope: 'required' },
    { check: 'test', result: 'NOT RUN', reason: 'missing node_modules', scope: 'required' },
  ]).verdict, 'GATE-INCOMPLETE');

  assert.equal(decideVerdict([
    { check: 'syntax', result: 'FAIL', exitCode: 1, scope: 'required' },
    { check: 'test', result: 'PASS', exitCode: 0, scope: 'required' },
  ]).verdict, 'GATE-FAIL');
});

test('empty directory reports GATE-INCOMPLETE', async () => {
  const result = await gate(await directory('empty'));
  assert.equal(result.verdict, 'GATE-INCOMPLETE');
  assert.equal(result.exitCode, 2);
});

test('zero-dependency Node service runs without node_modules and passes', async () => {
  const root = await nodeServiceProject('zero-dep');
  await put(root, 'src/main.js', 'export const ok = 2;\n');
  const { exec, calls } = fakeExec();
  const result = await gate(root, { exec });
  assert.equal(result.verdict, 'GATE-PASS');
  assert.equal(result.exitCode, 0);
  assert.ok(calls.some((c) => c.includes('--check src/main.js')));
  assert.ok(calls.some((c) => c.includes('npm run check')));
});

test('missing node_modules when dependencies exist reports test NOT RUN', async () => {
  const root = await nodeServiceProject('missing-modules', { dependencies: { redis: '6.4.0' }, withModules: false });
  await put(root, 'src/main.js', 'export const ok = 3;\n');
  const { exec, calls } = fakeExec();
  const result = await gate(root, { exec });
  assert.equal(result.verdict, 'GATE-INCOMPLETE');
  assert.equal(result.rows.find((r) => r.check === 'test').result, 'NOT RUN');
  assert.ok(!calls.some((c) => c.includes('npm run check')));
});

test('failing test emits GATE-FAIL', async () => {
  const root = await nodeServiceProject('fail-test');
  await put(root, 'src/main.js', 'export const ok = 4;\n');
  const { exec } = fakeExec((file) => (String(file).startsWith('npm') ? 1 : 0));
  const result = await gate(root, { exec });
  assert.equal(result.verdict, 'GATE-FAIL');
  assert.equal(result.exitCode, 1);
});

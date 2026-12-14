// Exercises the change manifest in throwaway repositories under the OS temp folder.
// Git writes happen only inside those temporary repositories.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkChangeManifest, collectChangeManifest, parseNameStatusZ } from './change-manifest.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'change-manifest.mjs');

function git(root, ...args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout.trim();
}

async function put(root, relative, content) {
  const file = path.join(root, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function repository() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dev-brain-manifest-'));
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 'fixture@example.invalid');
  git(root, 'config', 'user.name', 'Fixture');
  git(root, 'config', 'core.autocrlf', 'false');
  await put(root, 'src/keep.ts', 'export const keep = 1;\n');
  await put(root, 'src/edit.ts', 'export const edit = 1;\n');
  await put(root, 'src/remove.ts', 'export const remove = 1;\n');
  await put(root, 'src/move-me.ts', 'export const moved = 1;\n'.repeat(20));
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'base');
  return root;
}

test('parses rename records with two paths', () => {
  const entries = parseNameStatusZ('M\0a.ts\0R100\0old.ts\0new.ts\0D\0gone.ts\0');
  assert.deepEqual(entries, [
    { path: 'a.ts', status: 'modified' },
    { path: 'new.ts', status: 'renamed', from: 'old.ts' },
    { path: 'gone.ts', status: 'deleted' },
  ]);
});

test('lists added, untracked, modified, renamed, and deleted files and excludes evidence records', async () => {
  const root = await repository();
  try {
    await put(root, 'src/edit.ts', 'export const edit = 2;\n');
    await rm(path.join(root, 'src/remove.ts'));
    git(root, 'mv', 'src/move-me.ts', 'src/moved.ts');
    await put(root, 'src/new-untracked.ts', 'export const fresh = 1;\n');
    await put(root, '.brain/evidence/T-1/verify.txt', 'evidence\n');
    await put(root, 'docs/walkthroughs/T-1.md', '# Walkthrough\n');
    const result = await collectChangeManifest({ cwd: root, base: 'HEAD', task: 'T-1' });
    assert.equal(result.ok, true, result.reason);
    const byPath = Object.fromEntries(result.manifest.files.map((entry) => [entry.path, entry]));
    assert.equal(byPath['src/edit.ts'].status, 'modified');
    assert.equal(byPath['src/remove.ts'].status, 'deleted');
    assert.equal(byPath['src/remove.ts'].sha256, null);
    assert.equal(byPath['src/moved.ts'].status, 'renamed');
    assert.equal(byPath['src/moved.ts'].from, 'src/move-me.ts');
    assert.equal(byPath['src/new-untracked.ts'].untracked, true);
    assert.match(byPath['src/new-untracked.ts'].sha256, /^[a-f0-9]{64}$/);
    assert.equal(byPath['src/keep.ts'], undefined);
    assert.equal(byPath['docs/walkthroughs/T-1.md'], undefined);
    assert.ok(result.manifest.excluded.includes('docs/walkthroughs/T-1.md'));
    assert.ok(result.manifest.excluded.includes('.brain/evidence/T-1/verify.txt'));
    assert.match(result.manifest.fingerprint, /^sha256:[a-f0-9]{64}$/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('fingerprint is stable, ignores excluded records, and goes stale on any content change', async () => {
  const root = await repository();
  try {
    await put(root, 'src/new.ts', 'export const a = 1;\n');
    const first = await collectChangeManifest({ cwd: root, base: 'HEAD', task: 'T-2' });
    const second = await collectChangeManifest({ cwd: root, base: 'HEAD', task: 'T-2' });
    assert.equal(first.manifest.fingerprint, second.manifest.fingerprint);
    await put(root, 'docs/11-code-reviews/T-2.md', '# Review\n');
    let check = await checkChangeManifest(first.manifest, { cwd: root });
    assert.equal(check.ok, true);
    assert.equal(check.current, true, 'an excluded evidence record must not invalidate the manifest');
    await put(root, 'src/new.ts', 'export const a = 2;\n');
    check = await checkChangeManifest(first.manifest, { cwd: root });
    assert.equal(check.current, false);
    assert.deepEqual(check.changed, ['src/new.ts']);
    await put(root, 'src/late.ts', 'export const late = 1;\n');
    check = await checkChangeManifest(first.manifest, { cwd: root });
    assert.ok(check.changed.includes('src/late.ts'), 'a new untracked file must invalidate the manifest');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rename detection does not change the fingerprint', async () => {
  const root = await repository();
  try {
    await rm(path.join(root, 'src/move-me.ts'));
    await put(root, 'src/moved.ts', 'export const moved = 1;\n'.repeat(20));
    const unstaged = await collectChangeManifest({ cwd: root, base: 'HEAD' });
    git(root, 'add', '-A');
    const staged = await collectChangeManifest({ cwd: root, base: 'HEAD' });
    assert.ok(staged.manifest.files.some((entry) => entry.status === 'renamed'));
    assert.ok(!unstaged.manifest.files.some((entry) => entry.status === 'renamed'));
    assert.equal(unstaged.manifest.fingerprint, staged.manifest.fingerprint);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('reports NOT RUN instead of an empty manifest when Git cannot answer', async () => {
  const outside = await mkdtemp(path.join(os.tmpdir(), 'dev-brain-no-repo-'));
  const root = await repository();
  try {
    const notRepo = await collectChangeManifest({ cwd: outside, base: 'HEAD' });
    assert.equal(notRepo.ok, false);
    const badBase = await collectChangeManifest({ cwd: root, base: 'no-such-ref' });
    assert.equal(badBase.ok, false);
    assert.match(badBase.reason, /does not resolve/);
    const noBase = await collectChangeManifest({ cwd: root });
    assert.equal(noBase.ok, false);
    const escape = await collectChangeManifest({ cwd: root, base: 'HEAD', exclusions: ['../outside'] });
    assert.equal(escape.ok, false);
  } finally {
    await rm(outside, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test('command line writes the manifest outside the fingerprint and checks it', async () => {
  const root = await repository();
  try {
    await put(root, 'src/cli.ts', 'export const cli = 1;\n');
    const out = 'evidence-out/manifest.json';
    const write = spawnSync(process.execPath, [script, '--base', 'HEAD', '--task', 'T-3', '--out', out], { cwd: root, encoding: 'utf8' });
    assert.equal(write.status, 0, write.stderr);
    const stored = JSON.parse(await readFile(path.join(root, out), 'utf8'));
    assert.ok(stored.excluded.includes(out) || stored.exclusionRules.includes(out));
    const current = spawnSync(process.execPath, [script, '--check', out], { cwd: root, encoding: 'utf8' });
    assert.equal(current.status, 0, current.stdout + current.stderr);
    assert.match(current.stdout, /CURRENT/);
    await put(root, 'src/cli.ts', 'export const cli = 2;\n');
    const stale = spawnSync(process.execPath, [script, '--check', out], { cwd: root, encoding: 'utf8' });
    assert.equal(stale.status, 1);
    assert.match(stale.stdout, /STALE/);
    const notRun = spawnSync(process.execPath, [script, '--base', 'missing-ref'], { cwd: root, encoding: 'utf8' });
    assert.equal(notRun.status, 2);
    assert.match(notRun.stderr, /NOT RUN/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

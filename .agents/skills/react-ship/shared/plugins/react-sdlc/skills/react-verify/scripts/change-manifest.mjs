#!/usr/bin/env node
// One change manifest for verification and review.
// It lists added, modified, deleted, renamed, and untracked files against a base revision,
// and fingerprints their current content so evidence binds to exact bytes.
// It never stages, commits, or otherwise mutates the repository.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function git(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'buffer', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  return {
    ok: result.status === 0 && !result.error,
    stdout: result.stdout ? result.stdout.toString('utf8') : '',
    stderr: result.error ? result.error.message : (result.stderr ? result.stderr.toString('utf8').trim() : ''),
  };
}

const STATUS = { A: 'added', C: 'added', D: 'deleted', M: 'modified', R: 'renamed', T: 'modified', U: 'modified' };

/** Parses `git diff --name-status -z` output. Rename and copy entries carry two paths. */
export function parseNameStatus(raw) {
  const fields = raw.split('\0').filter((field) => field !== '');
  const files = [];
  for (let index = 0; index < fields.length; index += 1) {
    const code = fields[index];
    const letter = code[0];
    if (letter === 'R' || letter === 'C') {
      const from = fields[index + 1];
      const to = fields[index + 2];
      index += 2;
      files.push(letter === 'R' ? { path: to, status: 'renamed', from } : { path: to, status: 'added', from });
    } else {
      files.push({ path: fields[index + 1], status: STATUS[letter] ?? 'modified' });
      index += 1;
    }
  }
  return files;
}

async function contentHash(root, relative) {
  try {
    return createHash('sha256').update(await readFile(path.join(root, relative))).digest('hex');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') return null;
    throw error;
  }
}

/**
 * Collects the manifest. Returns { ok: false, reason } instead of an empty list when Git
 * cannot answer, so a caller can report NOT RUN rather than "no changes".
 */
export async function collectChangeManifest({ cwd = process.cwd(), base = 'HEAD' } = {}) {
  const inside = git(cwd, ['rev-parse', '--show-toplevel']);
  if (!inside.ok) return { ok: false, reason: `not a Git work tree or Git is unavailable: ${inside.stderr || 'unknown error'}` };
  const top = inside.stdout.trim();
  // The project can sit below the Git root. Git reports the prefix itself, which avoids
  // comparing differently spelled absolute paths (8.3 short names, symlinks, drive case).
  const prefixResult = git(cwd, ['rev-parse', '--show-prefix']);
  if (!prefixResult.ok) return { ok: false, reason: `git rev-parse --show-prefix failed: ${prefixResult.stderr}` };
  const prefix = prefixResult.stdout.trim();
  const resolvedBase = git(cwd, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  if (!resolvedBase.ok) return { ok: false, reason: `base revision "${base}" does not resolve to a commit` };

  // Working tree against the base: committed, staged, and unstaged changes to tracked files.
  const tracked = git(top, ['diff', '--name-status', '-z', '-M', '--no-ext-diff', resolvedBase.stdout.trim(), '--']);
  if (!tracked.ok) return { ok: false, reason: `git diff failed: ${tracked.stderr}` };
  // New files that Git does not track yet. A diff-only gate silently omits these.
  const untracked = git(top, ['ls-files', '--others', '--exclude-standard', '-z']);
  if (!untracked.ok) return { ok: false, reason: `git ls-files failed: ${untracked.stderr}` };

  const byPath = new Map();
  for (const entry of parseNameStatus(tracked.stdout)) byPath.set(entry.path, entry);
  for (const file of untracked.stdout.split('\0').filter(Boolean)) {
    if (!byPath.has(file)) byPath.set(file, { path: file, status: 'added', untracked: true });
  }

  const files = [];
  for (const entry of [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path))) {
    files.push({ ...entry, sha256: entry.status === 'deleted' ? null : await contentHash(top, entry.path) });
  }
  const fingerprint = createHash('sha256');
  for (const file of files) fingerprint.update(`${file.status}\t${file.path}\t${file.from ?? ''}\t${file.sha256 ?? ''}\n`);
  const head = git(top, ['rev-parse', 'HEAD']);
  const counts = {};
  for (const file of files) {
    const key = file.untracked ? 'untracked' : file.status;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return {
    ok: true,
    manifest: {
      schemaVersion: 1,
      root: top,
      prefix,
      base,
      baseCommit: resolvedBase.stdout.trim(),
      headCommit: head.ok ? head.stdout.trim() : null,
      counts,
      fingerprint: `sha256:${fingerprint.digest('hex')}`,
      files,
    },
  };
}

/**
 * Converts manifest paths (relative to the Git root) into paths relative to the directory the
 * manifest was collected from. Files outside that directory are excluded.
 */
export function manifestPathsFrom(manifest, { includeDeleted = false } = {}) {
  const prefix = manifest.prefix ?? '';
  return manifest.files
    .filter((file) => includeDeleted || file.status !== 'deleted')
    .filter((file) => file.path.startsWith(prefix))
    .map((file) => file.path.slice(prefix.length))
    .filter((relative) => relative !== '');
}

async function main() {
  const args = process.argv.slice(2);
  const options = { base: 'HEAD' };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--base') options.base = args[++index];
    else if (args[index] === '--out') options.out = args[++index];
    else if (args[index] === '--help') {
      console.log('node change-manifest.mjs [--base <ref>] [--out <file>]');
      return;
    } else throw new Error(`Unknown argument: ${args[index]}`);
  }
  if (!options.base) throw new Error('Missing value for --base');
  const result = await collectChangeManifest(options);
  if (!result.ok) {
    console.error(`CHANGE-MANIFEST NOT RUN: ${result.reason}`);
    process.exitCode = 2;
    return;
  }
  const text = `${JSON.stringify(result.manifest, null, 2)}\n`;
  if (options.out) await writeFile(options.out, text);
  else process.stdout.write(text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 2; });
}

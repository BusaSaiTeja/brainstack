#!/usr/bin/env node
// Dev Brain change manifest: the one list of changed paths that verification, review,
// documentation, and the walkthrough share. It covers added, modified, renamed, deleted,
// and untracked files against a recorded base, and fingerprints their current content.
// Git access is read-only (rev-parse, diff, ls-files). The script never stages or commits.
// The only file it writes is the --out file, and that path is excluded from the manifest.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { lstat, mkdir, readFile, readlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ALGORITHM = 'dev-brain-change-manifest/1';
export const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
export const DEFAULT_EXCLUSIONS = ['.brain/evidence/'];

const STATUS = { A: 'added', C: 'added', D: 'deleted', M: 'modified', R: 'renamed', T: 'type-changed', U: 'unmerged' };

function git(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'buffer', windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
  return {
    ok: result.status === 0 && !result.error,
    stdout: result.stdout ? result.stdout.toString('utf8') : '',
    stderr: result.error ? result.error.message : (result.stderr ? result.stderr.toString('utf8').trim() : ''),
  };
}

/** Parses `git diff --name-status -z` output. Rename and copy records carry two paths. */
export function parseNameStatusZ(raw) {
  const fields = raw.split('\0').filter((field) => field !== '');
  const entries = [];
  for (let index = 0; index < fields.length; index += 1) {
    const letter = fields[index][0];
    if (letter === 'R' || letter === 'C') {
      entries.push({ path: fields[index + 2], status: STATUS[letter], from: fields[index + 1] });
      index += 2;
    } else {
      entries.push({ path: fields[index + 1], status: STATUS[letter] ?? 'modified' });
      index += 1;
    }
  }
  return entries;
}

/** Byte-order comparison, so the fingerprint does not depend on the machine locale. */
export function compareBytes(left, right) {
  return Buffer.compare(Buffer.from(left, 'utf8'), Buffer.from(right, 'utf8'));
}

/** Normalizes an exclusion rule. A trailing slash means "this directory and everything below it". */
export function normalizeRule(rule) {
  const value = String(rule).trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!value || value.startsWith('/') || value.split('/').includes('..') || /^[A-Za-z]:/.test(value)) {
    throw new Error(`Exclusion must be a repository-relative path: ${rule}`);
  }
  return value;
}

export function isExcluded(file, rules) {
  return rules.some((rule) => (rule.endsWith('/') ? file.startsWith(rule) : file === rule));
}

async function describeContent(top, relative) {
  const target = path.join(top, relative);
  let info;
  try { info = await lstat(target); } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return { kind: 'deleted', sha256: null };
    throw error;
  }
  if (info.isSymbolicLink()) {
    const link = await readlink(target);
    return { kind: 'symlink', sha256: createHash('sha256').update(`symlink\0${link}`).digest('hex') };
  }
  if (info.isDirectory()) return { kind: 'directory', sha256: null };
  return { kind: 'file', sha256: createHash('sha256').update(await readFile(target)).digest('hex') };
}

function fingerprintOf(baseIdentity, contents) {
  const hash = createHash('sha256');
  hash.update(`${ALGORITHM}\nbase\t${baseIdentity}\n`);
  for (const [file, content] of contents) hash.update(`${file}\t${content.sha256 ?? content.kind}\n`);
  return `sha256:${hash.digest('hex')}`;
}

/**
 * Collects the manifest for the working tree against a base revision.
 * Returns { ok: false, reason } when Git cannot answer. Callers report that as NOT RUN,
 * never as "no changes".
 */
export async function collectChangeManifest({ cwd = process.cwd(), base, task = null, exclusions = [], extraExcludedFiles = [] } = {}) {
  if (!base) return { ok: false, reason: 'no base revision given; record the base before building a manifest' };
  const inside = git(cwd, ['rev-parse', '--show-toplevel']);
  if (!inside.ok) return { ok: false, reason: `not a Git work tree or Git is unavailable: ${inside.stderr || 'unknown error'}` };
  const top = inside.stdout.trim();

  let baseCommit = null;
  let diffBase = EMPTY_TREE;
  if (base !== 'empty') {
    const resolved = git(top, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
    if (!resolved.ok) return { ok: false, reason: `base revision "${base}" does not resolve to a commit` };
    baseCommit = resolved.stdout.trim();
    diffBase = baseCommit;
  }

  let rules;
  try {
    rules = [...new Set([...DEFAULT_EXCLUSIONS, ...exclusions, ...extraExcludedFiles].map(normalizeRule))];
  } catch (error) {
    return { ok: false, reason: error.message };
  }
  if (task) {
    for (const record of [`docs/walkthroughs/${task}.md`, `docs/11-code-reviews/${task}.md`]) {
      if (!rules.includes(record)) rules.push(record);
    }
  }

  // Tracked content: committed, staged, and unstaged changes against the base.
  const tracked = git(top, ['-c', 'core.quotePath=false', 'diff', '--name-status', '-z', '-M', '--no-ext-diff', diffBase, '--']);
  if (!tracked.ok) return { ok: false, reason: `git diff failed: ${tracked.stderr}` };
  // New files that Git does not track yet. A diff-only gate silently omits these.
  const untracked = git(top, ['ls-files', '--others', '--exclude-standard', '-z']);
  if (!untracked.ok) return { ok: false, reason: `git ls-files failed: ${untracked.stderr}` };

  const entries = parseNameStatusZ(tracked.stdout);
  for (const file of untracked.stdout.split('\0').filter(Boolean)) entries.push({ path: file, status: 'added', untracked: true });

  const files = [];
  const excluded = new Set();
  const paths = new Set();
  for (const entry of entries) {
    const touched = [entry.path, entry.from].filter(Boolean);
    if (touched.every((file) => isExcluded(file, rules))) { touched.forEach((file) => excluded.add(file)); continue; }
    files.push(entry);
    for (const file of touched) {
      if (isExcluded(file, rules)) excluded.add(file); else paths.add(file);
    }
  }

  const contents = new Map();
  for (const file of [...paths].sort(compareBytes)) contents.set(file, await describeContent(top, file));
  for (const entry of files) {
    const content = contents.get(entry.path) ?? { kind: 'deleted', sha256: null };
    entry.kind = content.kind;
    entry.sha256 = content.sha256;
  }
  files.sort((a, b) => compareBytes(a.path, b.path) || compareBytes(a.status, b.status));

  const counts = {};
  for (const entry of files) {
    const key = entry.untracked ? 'untracked' : entry.status;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const head = git(top, ['rev-parse', '--verify', '--quiet', 'HEAD']);
  return {
    ok: true,
    contents,
    manifest: {
      schemaVersion: 1,
      kind: 'dev-brain-change-manifest',
      task,
      scope: 'worktree',
      root: top,
      base,
      baseCommit,
      headCommit: head.ok ? head.stdout.trim() : null,
      createdAt: new Date().toISOString(),
      fingerprintAlgorithm: `${ALGORITHM}: sha256 over "base<TAB><baseCommit|empty-tree>" and one "<path><TAB><sha256|deleted|directory>" line per changed path, sorted in byte order. Renames count as their old and new paths. Status labels and excluded paths are not hashed.`,
      fingerprint: fingerprintOf(baseCommit ?? 'empty-tree', contents),
      counts,
      files,
      exclusionRules: rules,
      excluded: [...excluded].sort(compareBytes),
    },
  };
}

/** Recomputes a stored manifest with its own base and exclusion rules. Exclusions cannot be widened afterwards. */
export async function checkChangeManifest(stored, { cwd = process.cwd() } = {}) {
  if (!stored || stored.kind !== 'dev-brain-change-manifest' || stored.schemaVersion !== 1) {
    return { ok: false, reason: 'not a dev-brain-change-manifest with schemaVersion 1' };
  }
  const base = stored.baseCommit ?? (stored.base === 'empty' ? 'empty' : null);
  const fresh = await collectChangeManifest({ cwd, base, task: null, exclusions: stored.exclusionRules ?? [] });
  if (!fresh.ok) return fresh;
  const before = new Map(stored.files.flatMap((entry) => [[entry.path, entry.sha256 ?? entry.kind]]));
  const after = new Map(fresh.manifest.files.flatMap((entry) => [[entry.path, entry.sha256 ?? entry.kind]]));
  const changed = [];
  for (const [file, value] of after) if (before.get(file) !== value) changed.push(file);
  for (const file of before.keys()) if (!after.has(file)) changed.push(file);
  return {
    ok: true,
    current: fresh.manifest.fingerprint === stored.fingerprint,
    stored: stored.fingerprint,
    actual: fresh.manifest.fingerprint,
    changed: [...new Set(changed)].sort(compareBytes),
  };
}

function parseArguments(args) {
  const options = { exclusions: [] };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    const value = () => {
      const next = args[index + 1];
      if (next === undefined || next.startsWith('--')) throw new Error(`Missing value for ${flag}`);
      index += 1;
      return next;
    };
    if (flag === '--base') options.base = value();
    else if (flag === '--task') options.task = value();
    else if (flag === '--exclude') options.exclusions.push(value());
    else if (flag === '--out') options.out = value();
    else if (flag === '--check') options.check = value();
    else if (flag === '--help') options.help = true;
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return options;
}

/** Real path of the nearest existing ancestor, with the missing remainder appended. */
function realExisting(target) {
  let current = path.resolve(target);
  const rest = [];
  while (!existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    rest.unshift(path.basename(current));
    current = parent;
  }
  return path.join(realpathSync.native(current), ...rest);
}

const USAGE = [
  'node change-manifest.mjs --base <rev|empty> [--task <id>] [--exclude <path|dir/>]... [--out <file>]',
  'node change-manifest.mjs --check <manifest.json>',
  'Exit codes: 0 written or current, 1 stale (check mode), 2 NOT RUN.',
].join('\n');

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) { console.log(USAGE); return; }
  if (options.check) {
    let stored;
    try { stored = JSON.parse(await readFile(options.check, 'utf8')); } catch (error) {
      console.error(`CHANGE-MANIFEST: NOT RUN - cannot read ${options.check}: ${error.message}`);
      process.exitCode = 2; return;
    }
    const result = await checkChangeManifest(stored);
    if (!result.ok) { console.error(`CHANGE-MANIFEST: NOT RUN - ${result.reason}`); process.exitCode = 2; return; }
    if (result.current) { console.log(`CHANGE-MANIFEST: CURRENT ${result.actual}`); return; }
    console.log(`CHANGE-MANIFEST: STALE stored ${result.stored} actual ${result.actual}`);
    for (const file of result.changed) console.log(`  changed: ${file}`);
    process.exitCode = 1; return;
  }
  const top = git(process.cwd(), ['rev-parse', '--show-toplevel']);
  const extraExcludedFiles = [];
  if (options.out && top.ok) {
    // Compare real paths: Git prints long paths, while temp folders can arrive as 8.3 short names.
    const relative = path.relative(realExisting(top.stdout.trim()), realExisting(path.resolve(options.out))).split(path.sep).join('/');
    if (relative && !relative.startsWith('../') && relative !== '..' && !path.isAbsolute(relative)) extraExcludedFiles.push(relative);
  }
  const result = await collectChangeManifest({ base: options.base, task: options.task ?? null, exclusions: options.exclusions, extraExcludedFiles });
  if (!result.ok) { console.error(`CHANGE-MANIFEST: NOT RUN - ${result.reason}`); process.exitCode = 2; return; }
  const text = `${JSON.stringify(result.manifest, null, 2)}\n`;
  if (options.out) {
    await mkdir(path.dirname(path.resolve(options.out)), { recursive: true });
    await writeFile(options.out, text);
    console.log(`CHANGE-MANIFEST: WRITTEN ${result.manifest.fingerprint} (${result.manifest.files.length} entries) -> ${options.out}`);
  } else {
    process.stdout.write(text);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(`CHANGE-MANIFEST: NOT RUN - ${error.message}`); process.exitCode = 2; });
}

// Inventory new migrations and require the selected project's isolated-database validator.
// This does not run migrations or infer deployment history.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const directory = 'database/migrations';
const policyPath = `${directory}/migration-policy.json`;
const output = '.traceability/migrations-inventory.json';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const supported = /\.(?:sql|xml|ya?ml|json|prisma)$/i;

export async function inspectMigrations(root = process.cwd(), { base = '', runValidation = true } = {}) {
  root = path.resolve(root);
  if (/^0+$/.test(base)) base = '';
  const errors = [];
  let policyBytes;
  let policy;
  try { policyBytes = await readFile(path.join(root, policyPath)); policy = JSON.parse(policyBytes.toString()); }
  catch (error) { return { ok: false, errors: [`Migration policy unavailable or invalid: ${error.message}`], inventory: null }; }
  if (policy.schemaVersion !== 1) errors.push('Unsupported migration policy version.');
  const files = [];
  async function visit(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isSymbolicLink()) { errors.push(`Migration paths cannot be symbolic links: ${full}`); continue; }
      if (entry.isDirectory()) await visit(full);
      else if (entry.isFile() && supported.test(entry.name) && full !== path.join(root, policyPath)) {
        const bytes = await readFile(full);
        const relative = path.relative(root, full).split(path.sep).join('/');
        if (!bytes.length) errors.push(`Empty migration: ${relative}`);
        files.push({ path: relative, sha256: hash(bytes) });
      }
    }
  }
  await visit(path.join(root, directory));
  files.sort((a, b) => a.path.localeCompare(b.path));
  let history = 'NOT RUN: no base revision supplied';
  if (base) {
    if (!/^[a-f0-9]{7,64}$/i.test(base)) errors.push('Migration base revision must be a Git commit hash.');
    else {
      const validBase = spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: root, windowsHide: true });
      if (validBase.status !== 0) errors.push('Migration base revision is unavailable. Fetch the base commit.');
      else {
        const listed = spawnSync('git', ['ls-tree', '-r', '--name-only', '-z', base, '--', directory], { cwd: root, encoding: 'utf8', windowsHide: true });
        if (listed.status !== 0) errors.push('Could not read migrations at the base revision.');
        else {
          const oldFiles = listed.stdout.split('\0').filter((file) => file && file !== policyPath && supported.test(file));
          for (const old of oldFiles) {
            const current = files.find((file) => file.path === old);
            if (!current) { errors.push(`Previously committed migration cannot be removed: ${old}`); continue; }
            const previous = spawnSync('git', ['show', `${base}:${old}`], { cwd: root, windowsHide: true });
            if (previous.status !== 0) { errors.push(`Cannot read base migration: ${old}`); continue; }
            const repeatable = policy.runner === 'flyway' && /^R__.+\.sql$/i.test(path.basename(old));
            if (!repeatable && current.sha256 !== hash(previous.stdout)) errors.push(`Previously committed versioned migration changed: ${old}`);
          }
          history = 'Checked against the supplied base commit; Flyway repeatable scripts may change.';
        }
      }
    }
  }
  let validation = files.length ? 'NOT RUN' : 'SKIPPED: no versioned migrations';
  if (files.length) {
    if (typeof policy.engine !== 'string' || !policy.engine.trim() || !['flyway', 'liquibase', 'prisma', 'custom'].includes(policy.runner)) errors.push('Select an engine and supported runner in migration-policy.json.');
    if (policy.runner === 'flyway') {
      const versions = new Set();
      for (const file of files) {
        const name = path.basename(file.path);
        const match = name.match(/^V([0-9][0-9._]*)__.+\.sql$/i);
        if (!match && !/^R__.+\.sql$/i.test(name)) errors.push(`Invalid Flyway SQL migration name: ${file.path}`);
        if (match) {
          const version = match[1].replaceAll('_', '.');
          if (versions.has(version)) errors.push(`Duplicate Flyway version: ${version}`);
          versions.add(version);
        }
      }
    }
    const configured = policy.ciValidationScript;
    if (typeof configured !== 'string' || !/^scripts\/[A-Za-z0-9_./-]+\.mjs$/.test(configured) || configured.split('/').includes('..')) errors.push('Configure a repository-local scripts/*.mjs isolated-database validation script.');
    else {
      try {
        const target = path.resolve(root, configured);
        const relative = path.relative(await realpath(root), await realpath(target));
        if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) || !(await stat(target)).isFile()) throw new Error('not a repository file');
        if (runValidation && errors.length === 0) {
          const result = spawnSync(process.execPath, [target], { cwd: root, stdio: 'inherit', windowsHide: true });
          if (result.status !== 0 || result.error) errors.push(`Isolated migration validator failed or could not run: ${result.error?.message ?? result.status}`);
          else validation = 'PASS: project validator exited zero';
        }
      } catch { errors.push(`Migration validation script is missing or outside the repository: ${configured}`); }
    }
  }
  const inventory = { schemaVersion: 1, policySha256: hash(policyBytes), engine: policy.engine, runner: policy.runner,
    scope: 'Versioned files in database/migrations only; this does not prove current database or deployment state.', history, validation, files };
  return { ok: errors.length === 0, errors, inventory };
}

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== '--check') throw new Error('Use node scripts/migrations.mjs --check.');
  const result = await inspectMigrations(process.cwd(), { base: process.env.MIGRATIONS_BASE_SHA ?? '' });
  for (const error of result.errors) console.error(`ERROR: ${error}`);
  if (!result.ok) { process.exitCode = 1; return; }
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify(result.inventory, null, 2)}\n`);
  console.log(`Migration inventory: ${result.inventory.files.length} files. ${result.inventory.history} ${result.inventory.validation}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}

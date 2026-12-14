#!/usr/bin/env node
// node-verify gate: the single implementation behind gate.ps1 and gate.sh.
//
// Result states: PASS, FAIL, NOT RUN, NOT APPLICABLE (requires non-empty reason).
// Verdict: GATE-PASS (0), GATE-FAIL (1), GATE-INCOMPLETE (2).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const JS_FILES = /\.(?:js|mjs|cjs)$/;
const ESLINT_CONFIGS = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts'];
const MAX_ARG_CHARS = 7_000;

async function loadManifestHelpers() {
  const candidates = [
    path.resolve(SCRIPT_DIR, '../shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs'),
    path.resolve(SCRIPT_DIR, '../../../../sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return await import(pathToFileURL(candidate).href);
    }
  }
  return null;
}

function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

export function normalizeResult(row) {
  if (row.result === 'PASS') return row.exitCode === 0 ? 'PASS' : 'NOT RUN';
  if (row.result === 'FAIL') return 'FAIL';
  if (row.result === 'NOT APPLICABLE' && typeof row.reason === 'string' && row.reason.trim() !== '') return 'NOT APPLICABLE';
  return 'NOT RUN';
}

export function decideVerdict(rows) {
  const required = rows.filter((row) => row.scope === 'required');
  if (required.length === 0) return { verdict: 'GATE-INCOMPLETE', exitCode: 2, checks: ['no required checks'] };
  const states = required.map((row) => ({ check: row.check, result: normalizeResult(row) }));
  const failed = states.filter((row) => row.result === 'FAIL').map((row) => row.check);
  if (failed.length) return { verdict: 'GATE-FAIL', exitCode: 1, checks: failed };
  const notRun = states.filter((row) => row.result === 'NOT RUN').map((row) => row.check);
  if (notRun.length) return { verdict: 'GATE-INCOMPLETE', exitCode: 2, checks: notRun };
  return { verdict: 'GATE-PASS', exitCode: 0, checks: [] };
}

export function defaultExec(file, args, { cwd, shell = false, timeoutMs }) {
  const result = spawnSync(file, args, {
    cwd, shell, encoding: 'utf8', windowsHide: true, timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) return { status: null, output: '', error: result.error.message };
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function resolveBin(cwd, packageName, binName) {
  const manifest = readJson(path.join(cwd, 'node_modules', packageName, 'package.json'));
  if (!manifest) return null;
  const relative = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binName];
  if (!relative) return null;
  const file = path.join(cwd, 'node_modules', packageName, relative);
  return existsSync(file) ? file : null;
}

function batches(files) {
  const groups = [];
  let current = [];
  let length = 0;
  for (const file of files) {
    if (current.length && length + file.length + 1 > MAX_ARG_CHARS) {
      groups.push(current);
      current = [];
      length = 0;
    }
    current.push(file);
    length += file.length + 1;
  }
  if (current.length) groups.push(current);
  return groups;
}

export async function runGate(options = {}) {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const exec = options.exec ?? defaultExec;
  const timeoutMs = options.timeoutMs ?? 15 * 60_000;
  const log = options.log ?? ((line) => console.log(line));
  const rows = [];
  const notRun = (check, command, reason, scope = 'required') => rows.push({ check, command, exitCode: 'n/a', result: 'NOT RUN', reason, scope });
  const notApplicable = (check, command, reason) => rows.push({ check, command, exitCode: 'n/a', result: 'NOT APPLICABLE', reason, scope: 'required' });

  const pkg = readJson(path.join(cwd, 'package.json'));
  const scripts = pkg?.scripts ?? {};
  const declaresDeps = Object.keys(pkg?.dependencies ?? {}).length > 0 || Object.keys(pkg?.devDependencies ?? {}).length > 0;
  const hasModules = existsSync(path.join(cwd, 'node_modules'));
  log(`node-verify gate: ${pkg?.name ?? 'unknown package'} (${cwd})`);

  const runCommand = (check, display, invocations) => {
    log('');
    log(`-- ${check} ------------------------------------------`);
    log(`> ${display}`);
    let exitCode = 0;
    let output = '';
    for (const { file, args, shell } of invocations) {
      const result = exec(file, args, { cwd, shell, timeoutMs });
      output += result.output ?? '';
      if (result.status === null) {
        log(output);
        notRun(check, display, `invocation failed: ${result.error ?? 'no exit status'}`);
        return;
      }
      if (result.status !== 0) exitCode = result.status;
    }
    if (output) log(output.trimEnd());
    rows.push({ check, command: display, exitCode, result: exitCode === 0 ? 'PASS' : 'FAIL', output, scope: 'required' });
  };

  // -- 0. change manifest -----------------------------------------------------
  const helpers = options.manifest === undefined ? await loadManifestHelpers() : null;
  const manifestDisplay = `git diff --name-status ${options.base ?? 'HEAD'} + git ls-files --others`;
  let manifest = null;
  if (options.manifest !== undefined) {
    if (options.manifest.ok) {
      manifest = options.manifest.manifest;
      rows.push({ check: 'change-manifest', command: manifestDisplay, exitCode: 0, result: 'PASS', scope: 'required' });
    } else {
      notRun('change-manifest', manifestDisplay, options.manifest.reason);
    }
  } else if (!helpers) {
    notRun('change-manifest', manifestDisplay, 'change-manifest.mjs helper was not found');
  } else {
    const manifestResult = await helpers.collectChangeManifest({ cwd, base: options.base ?? 'HEAD' });
    if (manifestResult.ok) {
      manifest = manifestResult.manifest;
      rows.push({ check: 'change-manifest', command: manifestDisplay, exitCode: 0, result: 'PASS', scope: 'required' });
      const counts = Object.entries(manifest.counts).map(([k, v]) => `${k} ${v}`).join(', ') || 'no changes';
      log(`Change manifest: ${manifest.files.length} file(s) (${counts}); fingerprint ${manifest.fingerprint}`);
      if (options.manifestOut) await writeFile(options.manifestOut, `${JSON.stringify(manifest, null, 2)}\n`);
    } else {
      notRun('change-manifest', manifestDisplay, manifestResult.reason);
    }
  }

  const explicit = (options.diffPaths ?? []).map((f) => f.split(path.sep).join('/'));
  const manifestPaths = (manifest?.files ?? [])
    .filter((f) => f.kind !== 'deleted' && f.status !== 'deleted')
    .map((f) => f.path);
  const changedJs = (explicit.length || manifest)
    ? [...new Set([...explicit, ...manifestPaths])].filter((file) => JS_FILES.test(file) && existsSync(path.join(cwd, file)))
    : null;

  // -- 1. syntax check (node --check) -----------------------------------------
  const entryTarget = existsSync(path.join(cwd, 'src', 'main.js')) ? 'src/main.js'
    : (typeof pkg?.main === 'string' && existsSync(path.join(cwd, pkg.main)) ? pkg.main : null);
  const syntaxTargets = changedJs === null ? (entryTarget ? [entryTarget] : null)
    : (changedJs.length ? changedJs : (entryTarget ? [entryTarget] : []));
  const syntaxDisplay = syntaxTargets?.length ? `node --check ${syntaxTargets.join(' ')}` : 'node --check <changed js files>';
  if (!pkg) {
    notRun('syntax', syntaxDisplay, 'no package.json in the project directory');
  } else if (syntaxTargets === null) {
    notRun('syntax', syntaxDisplay, 'change manifest unavailable and no src/main.js or package.json main entry exists');
  } else if (syntaxTargets.length === 0) {
    notApplicable('syntax', syntaxDisplay, 'no changed JS files and no default entry point to syntax-check');
  } else {
    runCommand('syntax', syntaxDisplay, syntaxTargets.map((file) => ({ file: process.execPath, args: ['--check', file] })));
  }

  // -- 2. tests (npm run check | npm test) ------------------------------------
  const testScript = typeof scripts.check === 'string' ? 'check' : (typeof scripts.test === 'string' ? 'test' : null);
  const testDisplay = testScript ? `npm run ${testScript}` : 'npm test';
  if (!pkg) {
    notRun('test', testDisplay, 'no package.json in the project directory');
  } else if (!testScript) {
    notRun('test', testDisplay, 'package.json has neither "check" nor "test" script');
  } else if (declaresDeps && !hasModules) {
    notRun('test', testDisplay, 'node_modules is missing while dependencies are declared; run npm ci');
  } else {
    runCommand('test', testDisplay, [{ file: `npm run ${testScript}`, args: [], shell: true }]);
  }

  // -- 3. optional eslint (when eslint.config.* exists) -----------------------
  const hasEslintConfig = ESLINT_CONFIGS.some((name) => existsSync(path.join(cwd, name)));
  const lintDisplay = changedJs?.length ? `npx eslint ${changedJs.join(' ')}` : 'npx eslint <changed files>';
  if (!hasEslintConfig) {
    notApplicable('lint', lintDisplay, 'project does not configure eslint.config.*');
  } else if (changedJs === null) {
    notRun('lint', lintDisplay, 'change manifest unavailable and no explicit paths were given');
  } else if (changedJs.length === 0) {
    notApplicable('lint', lintDisplay, 'no changed .js/.mjs/.cjs files in manifest');
  } else {
    const eslint = resolveBin(cwd, 'eslint', 'eslint');
    if (!eslint) notRun('lint', lintDisplay, 'eslint.config.* exists but eslint is not installed in node_modules');
    else runCommand('lint', lintDisplay, batches(changedJs).map((group) => ({ file: process.execPath, args: [eslint, ...group] })));
  }

  // -- 4. release-scope live integration reminder -----------------------------
  notRun('live-integration', 'real store (e.g. TEST_REDIS_URL_FILE), upstream, and proxy smoke (release scope)', 'requires target store/environment beyond local unit doubles', 'release');

  // -- Report -----------------------------------------------------------------
  log('');
  log('## Gate results');
  log('| Check | Command | Exit code | Result |');
  log('|---|---|---|---|');
  for (const row of rows) log(`| ${row.check} | ${row.command} | ${row.exitCode} | ${normalizeResult(row)} |`);
  const explained = rows.filter((row) => row.reason);
  if (explained.length) {
    log('');
    log('## Not run and not applicable reasons');
    for (const row of explained) log(`- ${row.check} (${row.scope}): ${row.reason}`);
  }
  const failing = rows.filter((row) => row.result === 'FAIL');
  if (failing.length) {
    log('');
    log('## Failing lines (verbatim)');
    for (const row of failing) {
      const lines = (row.output ?? '').split(/\r?\n/).filter((line) => /error|Error|ERROR|not ok|✖/.test(line));
      const shown = lines.length ? lines : (row.output ?? '').split(/\r?\n/).filter(Boolean).slice(-20);
      for (const line of shown) log(line);
    }
  }
  const verdict = decideVerdict(rows);
  const releaseNotRun = rows.filter((row) => row.scope === 'release' && normalizeResult(row) !== 'PASS').map((row) => row.check);
  log('');
  if (releaseNotRun.length) log(`RELEASE-CHECKS-NOT-RUN: ${releaseNotRun.join(', ')} (node-ship requires them before production)`);
  log(verdict.exitCode === 0 ? 'GATE-PASS' : `${verdict.verdict}: ${verdict.checks.join(', ')}`);
  return { rows, manifest, ...verdict };
}

function parseArgs(argv) {
  const options = { diffPaths: [] };
  const value = (index, flag) => {
    if (!argv[index + 1] || argv[index + 1].startsWith('--')) throw new Error(`Missing value for ${flag}`);
    return argv[index + 1];
  };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === '--project') options.cwd = value(index++, flag);
    else if (flag === '--base') options.base = value(index++, flag);
    else if (flag === '--manifest-out') options.manifestOut = value(index++, flag);
    else if (flag === '--diff-path') options.diffPaths.push(value(index++, flag));
    else if (flag === '--diff-paths') options.diffPaths.push(...value(index++, flag).split(',').map((item) => item.trim()).filter(Boolean));
    else if (flag === '--help') options.help = true;
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return options;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.log('GATE-INCOMPLETE: invalid arguments');
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log('node gate.mjs [--project <dir>] [--base <ref>] [--diff-path <file>]... [--manifest-out <file>]');
    return;
  }
  const result = await runGate(options);
  process.exitCode = result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.stack ?? error.message);
    console.log('GATE-INCOMPLETE: gate script error');
    process.exitCode = 2;
  });
}

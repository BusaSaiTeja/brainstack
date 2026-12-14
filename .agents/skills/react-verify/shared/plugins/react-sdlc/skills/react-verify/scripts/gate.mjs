#!/usr/bin/env node
// react-verify gate: the one implementation behind gate.ps1 and gate.sh.
//
// Result states: PASS (ran, clean), FAIL (ran, found a defect), NOT RUN (did not execute),
// NOT APPLICABLE (justified by the change manifest; needs a recorded reason).
// Verdict: GATE-PASS (exit 0) only when every required check is PASS or justified NOT APPLICABLE.
// Any required FAIL gives GATE-FAIL (exit 1). Otherwise any required NOT RUN gives GATE-INCOMPLETE (exit 2).
// A missing tool, script, dependency folder, or Git answer is NOT RUN, never a pass.
// The script runs once. It does not retry, auto-fix, install, or mutate Git state.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectChangeManifest, manifestPathsFrom } from './change-manifest.mjs';

export const HOSTING_MODES = ['static-export', 'node-server'];
const LINTABLE = /\.(?:ts|tsx|js|jsx|mjs|cjs)$/;
const ESLINT_CONFIGS = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts'];
const NEXT_CONFIGS = ['next.config.ts', 'next.config.mjs', 'next.config.js', 'next.config.cjs'];
// Windows CreateProcess rejects command lines above 32,767 characters; batch long file lists.
const MAX_ARG_CHARS = 7_000;

function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

/** Fails closed: unknown states, PASS without exit 0, and unexplained NOT APPLICABLE count as NOT RUN. */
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

/** Static check that Next.js scripts and configuration match the declared hosting mode. */
export function analyzeNextMode({ hostingMode, configText, scripts = {} }) {
  const findings = [];
  if (!HOSTING_MODES.includes(hostingMode)) {
    findings.push(`hostingMode must be static-export or node-server (found: ${hostingMode ?? 'undeclared'})`);
  }
  if (configText === null) findings.push('next.config.(ts|mjs|js|cjs) is missing');
  const output = configText === null ? null
    : (/\boutput\s*:\s*['"`](export|standalone)['"`]/.exec(configText)?.[1] ?? null);
  if (!/\bnext\s+build\b/.test(scripts.build ?? '')) findings.push('scripts.build must run "next build"');
  for (const [name, command] of Object.entries(scripts)) {
    if (/\bnext\s+export\b/.test(command)) findings.push(`scripts.${name} uses "next export", which Next.js removed; use output: "export"`);
  }
  if (hostingMode === 'static-export') {
    if (output !== 'export') findings.push('static-export requires output: "export" in next.config');
    for (const [name, command] of Object.entries(scripts)) {
      if (/\bnext\s+start\b/.test(command)) findings.push(`scripts.${name} runs "next start", which does not serve a static export; serve out/ instead`);
    }
    if (scripts.start && !/(?:^|[\s/'"=])out(?:[/\s'"]|$)/.test(scripts.start)) {
      findings.push('scripts.start must serve the exported out/ directory');
    }
  }
  if (hostingMode === 'node-server') {
    if (output === 'export') findings.push('node-server cannot use output: "export"; remove it or select static-export');
    const start = scripts.start ?? '';
    if (!start) findings.push('node-server requires scripts.start to run the server artifact');
    else if (output === 'standalone' && !/\.next[\\/]standalone[\\/]server\.js/.test(start)) {
      findings.push('output: "standalone" requires scripts.start to run "node .next/standalone/server.js"');
    } else if (output === null && !/\bnext\s+start\b/.test(start)) {
      findings.push('the default Next.js server output requires scripts.start to run "next start"');
    }
  }
  return { output, findings };
}

export function detectProfile(cwd, { profile, hostingMode } = {}) {
  const bootstrap = readJson(path.join(cwd, '.bootstrap', 'files.json'));
  const pkg = readJson(path.join(cwd, 'package.json'));
  const hasNext = Boolean(pkg?.dependencies?.next || pkg?.devDependencies?.next);
  return {
    framework: profile ?? bootstrap?.framework ?? (hasNext ? 'nextjs' : 'vite'),
    hostingMode: hostingMode ?? bootstrap?.hostingMode ?? null,
    pkg,
  };
}

function resolveBin(cwd, packageName, binName) {
  const manifest = readJson(path.join(cwd, 'node_modules', packageName, 'package.json'));
  if (!manifest) return null;
  const relative = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binName];
  if (!relative) return null;
  const file = path.join(cwd, 'node_modules', packageName, relative);
  return existsSync(file) ? file : null;
}

export function defaultExec(file, args, { cwd, shell = false, timeoutMs }) {
  const result = spawnSync(file, args, {
    cwd, shell, encoding: 'utf8', windowsHide: true, timeout: timeoutMs, maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) return { status: null, output: '', error: result.error.message };
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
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
  const timeoutMs = options.timeoutMs ?? 20 * 60_000;
  const log = options.log ?? ((line) => console.log(line));
  const rows = [];
  const notRun = (check, command, reason, scope = 'required') => rows.push({ check, command, exitCode: 'n/a', result: 'NOT RUN', reason, scope });
  const notApplicable = (check, command, reason) => rows.push({ check, command, exitCode: 'n/a', result: 'NOT APPLICABLE', reason, scope: 'required' });

  const { framework, hostingMode, pkg } = detectProfile(cwd, options);
  const scripts = pkg?.scripts ?? {};
  const hasModules = existsSync(path.join(cwd, 'node_modules'));
  log(`react-verify gate: profile ${framework}${framework === 'nextjs' ? ` (${hostingMode ?? 'hostingMode undeclared'})` : ''}`);

  const runCommand = (check, display, invocations, { after } = {}) => {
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
    let findings = [];
    if (exitCode === 0 && after) findings = after();
    const result = exitCode === 0 && findings.length === 0 ? 'PASS' : 'FAIL';
    rows.push({ check, command: display, exitCode, result, output, findings, scope: 'required' });
  };

  const npmScript = (check, script, { after } = {}) => {
    const display = `npm run ${script}`;
    if (!pkg) return notRun(check, display, 'no package.json in the project directory');
    if (typeof scripts[script] !== 'string') return notRun(check, display, `package.json has no "${script}" script`);
    if (!/^[\w:.-]+$/.test(script)) return notRun(check, display, 'script name contains unsupported characters');
    if (!hasModules) return notRun(check, display, 'node_modules is missing; install dependencies with npm ci');
    // One validated command string: npm is a .cmd shim on Windows, and Node rejects spawning it without a shell.
    return runCommand(check, display, [{ file: `npm run ${script}`, args: [], shell: true }], { after });
  };

  // -- 0. change manifest: the evidence scope, including untracked files ------
  let lintTargets = null;
  const manifestResult = options.manifest !== undefined
    ? options.manifest
    : await collectChangeManifest({ cwd, base: options.base ?? 'HEAD' });
  const manifestDisplay = `git diff --name-status ${options.base ?? 'HEAD'} + git ls-files --others`;
  let manifest = null;
  if (manifestResult.ok) {
    manifest = manifestResult.manifest;
    rows.push({ check: 'change-manifest', command: manifestDisplay, exitCode: 0, result: 'PASS', scope: 'required' });
    const counts = Object.entries(manifest.counts).map(([key, value]) => `${key} ${value}`).join(', ') || 'no changes';
    log(`Change manifest: ${manifest.files.length} file(s) (${counts}); fingerprint ${manifest.fingerprint}`);
    if (options.manifestOut) await writeFile(options.manifestOut, `${JSON.stringify(manifest, null, 2)}\n`);
  } else {
    notRun('change-manifest', manifestDisplay, manifestResult.reason);
  }
  const explicit = (options.diffPaths ?? []).map((file) => file.split(path.sep).join('/'));
  if (explicit.length || manifest) {
    const fromManifest = manifest ? manifestPathsFrom(manifest) : [];
    const omitted = fromManifest.filter((file) => LINTABLE.test(file) && !explicit.includes(file));
    if (explicit.length && omitted.length) {
      log(`NOTE: added ${omitted.length} changed file(s) from the change manifest that the explicit path list omitted: ${omitted.join(', ')}`);
    }
    lintTargets = [...new Set([...explicit, ...fromManifest])]
      .filter((file) => LINTABLE.test(file) && existsSync(path.join(cwd, file)));
  }

  if (framework === 'nextjs') {
    // -- Next.js: mode/script agreement, then whole-project project scripts ---
    const configFile = NEXT_CONFIGS.find((name) => existsSync(path.join(cwd, name)));
    const configText = configFile ? readFileSync(path.join(cwd, configFile), 'utf8') : null;
    const { output, findings } = analyzeNextMode({ hostingMode, configText, scripts });
    if (!pkg) notRun('mode-scripts', 'static analysis of next.config and package.json scripts', 'no package.json in the project directory');
    else {
      log('');
      log('-- mode-scripts ------------------------------------------');
      for (const finding of findings) log(`error: ${finding}`);
      rows.push({ check: 'mode-scripts', command: 'static analysis of next.config and package.json scripts', exitCode: findings.length ? 1 : 0,
        result: findings.length ? 'FAIL' : 'PASS', findings, scope: 'required' });
    }
    npmScript('typecheck', 'typecheck');
    npmScript('lint', 'lint');
    npmScript('test', 'test');
    npmScript('build', 'build', {
      after: () => {
        if (hostingMode === 'static-export') {
          return existsSync(path.join(cwd, 'out', 'index.html')) ? [] : ['error: build did not produce out/index.html for static-export'];
        }
        if (hostingMode === 'node-server') {
          const artifact = output === 'standalone' ? path.join('.next', 'standalone', 'server.js') : path.join('.next', 'BUILD_ID');
          return existsSync(path.join(cwd, artifact)) ? [] : [`error: build did not produce ${artifact.split(path.sep).join('/')}`];
        }
        return ['error: hostingMode is undeclared, so the build artifact cannot be checked'];
      },
    });
    const browser = 'a browser run against the built artifact in its hosting mode; this gate starts no browser';
    notRun('hydration', 'browser journey (release scope)', `needs ${browser}`, 'release');
    notRun('direct-routes', 'browser or HTTP probe of every exported/served route (release scope)', `needs ${browser}`, 'release');
  } else {
    // -- Vite SPA: whole-project typecheck, diff-scoped lint -----------------
    const typecheckDisplay = typeof scripts.typecheck === 'string' ? 'npm run typecheck' : 'npx tsc --noEmit';
    if (!pkg) notRun('typecheck', typecheckDisplay, 'no package.json in the project directory');
    else if (typeof scripts.typecheck === 'string') npmScript('typecheck', 'typecheck');
    else if (!existsSync(path.join(cwd, 'tsconfig.json'))) notRun('typecheck', typecheckDisplay, 'no tsconfig.json and no typecheck script');
    else {
      const tsc = resolveBin(cwd, 'typescript', 'tsc');
      if (!tsc) notRun('typecheck', typecheckDisplay, 'typescript is not installed in node_modules; install dependencies with npm ci');
      else runCommand('typecheck', typecheckDisplay, [{ file: process.execPath, args: [tsc, '--noEmit'] }]);
    }

    const lintDisplay = lintTargets?.length ? `npx eslint ${lintTargets.join(' ')}` : 'npx eslint <changed files>';
    const eslint = resolveBin(cwd, 'eslint', 'eslint');
    if (!pkg) notRun('lint', lintDisplay, 'no package.json in the project directory');
    else if (!ESLINT_CONFIGS.some((name) => existsSync(path.join(cwd, name)))) notRun('lint', lintDisplay, 'no eslint.config.* file; run react-sdlc:react-bootstrap first');
    else if (lintTargets === null) notRun('lint', lintDisplay, 'the change manifest is unavailable and no explicit paths were given');
    else if (lintTargets.length === 0) {
      notApplicable('lint', lintDisplay, `the change manifest lists ${manifest?.files.length ?? 0} file(s) and none is an existing .ts/.tsx/.js/.jsx/.mjs/.cjs file`);
    } else if (!eslint) notRun('lint', lintDisplay, 'eslint is not installed in node_modules; install dependencies with npm ci');
    else {
      runCommand('lint', lintDisplay, batches(lintTargets).map((group) => ({ file: process.execPath, args: [eslint, ...group] })));
    }
  }

  // -- Report: the table shape sdlc-verify's output contract expects ---------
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
      const lines = [...(row.findings ?? []), ...(row.output ?? '').split(/\r?\n/).filter((line) => /error|Error|ERROR/.test(line))];
      // A failure whose output has no "error" line still shows its last lines, never nothing.
      const shown = lines.length ? lines : (row.output ?? '').split(/\r?\n/).filter(Boolean).slice(-20);
      for (const line of shown) log(line);
    }
  }
  const verdict = decideVerdict(rows);
  const releaseNotRun = rows.filter((row) => row.scope === 'release' && normalizeResult(row) !== 'PASS').map((row) => row.check);
  log('');
  if (releaseNotRun.length) log(`RELEASE-CHECKS-NOT-RUN: ${releaseNotRun.join(', ')} (react-ship requires them before release)`);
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
    else if (flag === '--profile') options.profile = value(index++, flag);
    else if (flag === '--hosting-mode') options.hostingMode = value(index++, flag);
    else if (flag === '--manifest-out') options.manifestOut = value(index++, flag);
    else if (flag === '--diff-path') options.diffPaths.push(value(index++, flag));
    else if (flag === '--diff-paths') options.diffPaths.push(...value(index++, flag).split(',').map((item) => item.trim()).filter(Boolean));
    else if (flag === '--help') options.help = true;
    else throw new Error(`Unknown argument: ${flag}`);
  }
  if (options.profile && !['vite', 'nextjs'].includes(options.profile)) throw new Error('--profile must be vite or nextjs');
  if (options.hostingMode && !HOSTING_MODES.includes(options.hostingMode)) throw new Error('--hosting-mode must be static-export or node-server');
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
    console.log('node gate.mjs [--project <dir>] [--base <ref>] [--diff-path <file>]... [--profile vite|nextjs] [--hosting-mode static-export|node-server] [--manifest-out <file>]');
    return;
  }
  const result = await runGate(options);
  process.exitCode = result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    // A crashed gate proves nothing; it must not read as a pass or as a check failure.
    console.error(error.stack ?? error.message);
    console.log('GATE-INCOMPLETE: gate script error');
    process.exitCode = 2;
  });
}

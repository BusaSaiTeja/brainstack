#!/usr/bin/env node
// Offline consistency check for a project adopted by Dev Brain. Vendored into
// .brain/snapshot/check-rules.mjs by `dev-brain init` and `dev-brain sync`. Zero dependencies.
// Usage: node .brain/snapshot/check-rules.mjs [--project <dir>] [--change-manifest <file>] [--json]
// Hashes use LF-normalized text so CRLF checkouts do not report false drift.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MARKERS = {
  globalStart: '<!-- brain:global:start -->',
  globalEnd: '<!-- brain:global:end -->',
  profilesStart: '<!-- brain:profiles:start -->',
  profilesEnd: '<!-- brain:profiles:end -->',
};
export const OWNER_ROLES = ['business-owner', 'product-owner', 'technical-owner', 'security-owner', 'release-owner', 'operations-owner', 'dev-brain-maintainer'];
export const EXCEPTION_FIELDS = ['ruleId', 'reason', 'scope', 'compensatingControl', 'owner', 'reviewDate', 'expiry'];
export const NON_WAIVABLE = ['GLOBAL-01', 'GLOBAL-04', 'GLOBAL-08', 'GLOBAL-09', 'SEC-02', 'SEC-10', 'ID-02', 'ID-03', 'EVID-03', 'MOB-11'];

export const normalizeEol = (s) => s.replace(/\r\n/g, '\n');
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const isText = (buf) => !buf.includes(0);
export const hashText = (s) => sha(normalizeEol(s));
export const hashBytes = (buf) => (isText(buf) ? hashText(buf.toString('utf8')) : sha(buf));

// Tree hash over { rel, content } entries, LF-normalized for text, sha256sum line format.
export function hashFiles(files) {
  const lines = files
    .map((f) => ({ rel: f.rel, h: hashBytes(Buffer.isBuffer(f.content) ? f.content : Buffer.from(f.content)) }))
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))
    .map((f) => `${f.h}  ${f.rel}\n`)
    .join('');
  return sha(lines);
}

export function hashDir(abs) {
  const files = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else if (e.isFile()) files.push({ rel: r, content: fs.readFileSync(path.join(dir, e.name)) });
    }
  };
  if (!fs.existsSync(abs)) return null;
  walk(abs, '');
  return hashFiles(files);
}

function lineAfter(text, index) {
  const nl = text.indexOf('\n', index);
  return nl === -1 ? -1 : nl + 1;
}

// Split AGENTS.md around the two managed blocks. Everything outside the block contents is project-owned.
export function parseAgents(text) {
  const found = {};
  for (const [key, marker] of Object.entries(MARKERS)) {
    const positions = [];
    let i = text.indexOf(marker);
    while (i !== -1) {
      if (i === 0 || text[i - 1] === '\n') positions.push(i);
      i = text.indexOf(marker, i + 1);
    }
    if (positions.length !== 1) return { ok: false, error: `${marker} appears ${positions.length} time(s) at line start; expected 1`, anyMarker: Object.values(MARKERS).some((m) => text.includes(m)) };
    found[key] = positions[0];
  }
  const order = [found.globalStart, found.globalEnd, found.profilesStart, found.profilesEnd];
  if (!order.every((v, k) => k === 0 || v > order[k - 1])) return { ok: false, error: 'brain markers are out of order', anyMarker: true };
  const gStart = lineAfter(text, found.globalStart);
  const pStart = lineAfter(text, found.profilesStart);
  if (gStart === -1 || pStart === -1 || gStart > found.globalEnd || pStart > found.profilesEnd) return { ok: false, error: 'start marker must end its line', anyMarker: true };
  return {
    ok: true,
    head: text.slice(0, gStart),
    global: text.slice(gStart, found.globalEnd),
    middle: text.slice(found.globalEnd, pStart),
    profiles: text.slice(pStart, found.profilesEnd),
    tail: text.slice(found.profilesEnd),
  };
}

export function joinAgents(parts) {
  return parts.head + parts.global + parts.middle + parts.profiles + parts.tail;
}

const CREDENTIAL_KEY = /(pass(word|wd)?|secret|token|api[-_]?key|credential|private[-_]?key|client[-_]?secret)/i;
const CREDENTIAL_VALUE = /(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|xox[abprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;

// Product configuration must never hold credentials. Returns issue strings.
export function credentialIssues(value, where = 'brain.json') {
  const issues = [];
  const visit = (v, p) => {
    if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${p}[${i}]`));
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (CREDENTIAL_KEY.test(k)) issues.push(`${where}: key ${p}.${k} looks like a credential`);
        visit(x, `${p}.${k}`);
      }
    } else if (typeof v === 'string' && CREDENTIAL_VALUE.test(v)) issues.push(`${where}: value at ${p} looks like a credential`);
  };
  visit(value, '$');
  return issues;
}

// Local exceptions: complete records, owner role, not expired, never for non-waivable rules.
export function exceptionIssues(brain, nonWaivable = [], today = new Date().toISOString().slice(0, 10)) {
  const issues = [];
  (brain.exceptions || []).forEach((e, i) => {
    const label = `exceptions[${i}]${e.ruleId ? ` (${e.ruleId})` : ''}`;
    const missing = EXCEPTION_FIELDS.filter((f) => !e[f]);
    if (missing.length) issues.push(`${label} is missing ${missing.join(', ')}`);
    if (e.owner && !OWNER_ROLES.includes(e.owner)) issues.push(`${label} owner must be a role: ${OWNER_ROLES.join(', ')}`);
    if (e.expiry && e.expiry < today) issues.push(`${label} expired on ${e.expiry}`);
    for (const field of ['reviewDate', 'expiry']) if (e[field] && (!/^\d{4}-\d{2}-\d{2}$/.test(e[field]) || Number.isNaN(Date.parse(e[field])) || new Date(e[field]).toISOString().slice(0, 10) !== e[field])) issues.push(`${label} ${field} is not a valid date`);
    if (e.reviewDate && e.reviewDate > e.expiry) issues.push(`${label} reviewDate must not follow expiry`);
    if (e.ruleId && nonWaivable.includes(e.ruleId)) issues.push(`${label} targets non-waivable rule ${e.ruleId}`);
  });
  return issues;
}

// Compare a change manifest ({ filesChanged, newDependencies, ... }) with brain.json actionLimits.
export function actionLimitIssues(limits, manifest) {
  const issues = [];
  for (const [key, max] of Object.entries(limits || {})) {
    const field = key.replace(/^max(.)/, (_, c) => c.toLowerCase());
    const actual = field === 'filesChanged' && Array.isArray(manifest.files) ? manifest.files.length : manifest[field];
    if (typeof actual !== 'number' || !Number.isFinite(actual)) issues.push(`${field} is missing; action limit cannot be checked`);
    else if (actual > max) issues.push(`${field} ${actual} exceeds ${key} ${max}`);
  }
  return issues;
}

function readJson(file) {
  try { return { data: JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) }; } catch (error) {
    return { error: error.code === 'ENOENT' ? 'missing' : error.message };
  }
}

const result = (id, res, note = '', required = true) => ({ id, result: res, required, note });

export function runChecks(projectDir, { changeManifest = null } = {}) {
  const checks = [];
  const notes = [];
  const lockRead = readJson(path.join(projectDir, 'brain.lock.json'));
  if (lockRead.error) return { checks: [result('lock', 'FAIL', `brain.lock.json ${lockRead.error}; run dev-brain init`)], notes };
  const lock = lockRead.data;
  checks.push(result('lock', 'PASS', `pinned ${lock.brain.cacheId}`));
  if (lock.brain.dirty) notes.push(`brain was dirty or uncommitted when pinned (allowed by --allow-dirty): ${lock.brain.cacheId}`);
  const brainRead = readJson(path.join(projectDir, 'brain.json'));
  if (brainRead.error) checks.push(result('brain-json', 'FAIL', `brain.json ${brainRead.error}`));
  else {
    const b = brainRead.data;
    const same = JSON.stringify(b.profiles) === JSON.stringify(lock.selection.profiles)
      && (b.routing || 'profiles') === (lock.selection.routing || 'profiles')
      && JSON.stringify(b.choices || {}) === JSON.stringify(lock.selection.choices || {});
    const cred = credentialIssues(b);
    if (cred.length) checks.push(result('brain-json', 'FAIL', cred.join('; ')));
    else checks.push(same ? result('brain-json', 'PASS', 'selection matches the lock')
      : result('brain-json', 'FAIL', 'brain.json routing, profiles or choices differ from brain.lock.json; run dev-brain sync --to <revision>'));
    const ex = exceptionIssues(b, lock.selection.exceptionsPolicy || []);
    checks.push(ex.length ? result('exceptions', 'FAIL', ex.join('; ')) : result('exceptions', 'PASS', `${(b.exceptions || []).length} exception(s) valid`));
    if (changeManifest) {
      const m = readJson(changeManifest);
      const issues = m.error ? [`change manifest ${m.error}`] : actionLimitIssues(b.actionLimits, m.data);
      checks.push(issues.length ? result('action-limits', 'FAIL', issues.join('; ')) : result('action-limits', 'PASS', 'within actionLimits'));
    } else if (b.actionLimits) {
      checks.push(result('action-limits', 'NOT RUN', 'pass --change-manifest <file> to compare actionLimits'));
    }
  }
  const agentsText = fs.existsSync(path.join(projectDir, 'AGENTS.md')) ? fs.readFileSync(path.join(projectDir, 'AGENTS.md'), 'utf8') : null;
  const parts = agentsText === null ? { ok: false, error: 'AGENTS.md is missing' } : parseAgents(agentsText);
  if (!parts.ok) checks.push(result('agents-markers', 'FAIL', parts.error));
  else {
    checks.push(result('agents-markers', 'PASS', 'one global and one profiles block'));
    const snapGlobal = path.join(projectDir, '.brain', 'snapshot', 'rules', 'global.md');
    const globalOk = fs.existsSync(snapGlobal) && normalizeEol(parts.global) === normalizeEol(fs.readFileSync(snapGlobal, 'utf8'));
    const globalHash = hashText(parts.global) === lock.managed['AGENTS.md#brain:global'];
    checks.push(globalOk && globalHash ? result('global-block', 'PASS', 'equals pinned rules/global.md')
      : result('global-block', 'FAIL', 'global block differs from the pinned rules/global.md (edited locally?)'));
    checks.push(hashText(parts.profiles) === lock.managed['AGENTS.md#brain:profiles'] ? result('profiles-block', 'PASS', 'matches the lock')
      : result('profiles-block', 'FAIL', 'profiles block differs from the lock (edited locally?)'));
  }
  for (const [rel, expected] of Object.entries(lock.managed)) {
    if (rel.startsWith('AGENTS.md#')) continue;
    const abs = path.join(projectDir, rel);
    const actual = rel.endsWith('/') ? hashDir(abs) : (fs.existsSync(abs) ? hashBytes(fs.readFileSync(abs)) : null);
    if (actual === expected) checks.push(result(`managed:${rel}`, 'PASS'));
    else checks.push(result(`managed:${rel}`, 'FAIL', actual === null ? 'missing' : 'differs from the lock (edited locally?)'));
  }
  for (const r of lock.redirects || []) {
    const abs = path.join(projectDir, r.path);
    const text = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    const target = path.resolve(path.dirname(abs), r.target);
    const ok = text.includes(r.reference) && fs.existsSync(target);
    checks.push(ok ? result(`redirect:${r.path}`, 'PASS', `references ${r.reference}`)
      : result(`redirect:${r.path}`, 'FAIL', `must reference ${r.reference} and resolve to AGENTS.md`));
  }
  const drift = (lock.snapshot || []).filter((s) => {
    const abs = path.join(projectDir, s.path);
    return !fs.existsSync(abs) || hashBytes(fs.readFileSync(abs)) !== s.sha256;
  });
  checks.push(drift.length ? result('snapshot', 'FAIL', `changed or missing: ${drift.map((d) => d.path).join(', ')}`)
    : result('snapshot', 'PASS', `${(lock.snapshot || []).length} pinned file(s) intact`));
  const ignore = fs.existsSync(path.join(projectDir, '.gitignore')) ? fs.readFileSync(path.join(projectDir, '.gitignore'), 'utf8') : '';
  checks.push(/^\/?\.brain\/evidence\/?$/m.test(ignore) ? result('gitignore', 'PASS', '.brain/evidence/ is ignored')
    : result('gitignore', 'FAIL', '.gitignore must ignore .brain/evidence/'));
  return { checks, notes };
}

function main(argv) {
  const opt = (name) => { const i = argv.indexOf(name); return i === -1 ? null : argv[i + 1]; };
  const projectDir = path.resolve(opt('--project') || process.cwd());
  const { checks, notes } = runChecks(projectDir, { changeManifest: opt('--change-manifest') });
  const failed = checks.some((c) => c.result === 'FAIL');
  const incomplete = checks.some((c) => c.required && c.result === 'NOT RUN');
  const overall = failed ? 'FAIL' : incomplete ? 'INCOMPLETE' : 'PASS';
  if (argv.includes('--json')) console.log(JSON.stringify({ checks, notes, overall }, null, 2));
  else {
    for (const c of checks) console.log(`${c.result.padEnd(14)} ${c.id}${c.note ? ` - ${c.note}` : ''}`);
    for (const n of notes) console.log(`INFO           ${n}`);
    console.log(`Overall: ${overall}`);
  }
  return failed ? 1 : incomplete ? 2 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

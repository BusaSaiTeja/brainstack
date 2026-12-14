#!/usr/bin/env node
// check-design-structure.mjs - check an MD.060 or MD.070 design document
// against the Portal structure profile (profiles/documents/nalsoft-structure.json).
//
//   node check-design-structure.mjs --kind md060|md070 --file <doc.md>
//        [--profile <nalsoft-structure.json>] [--final] [--json]
//
// Fixed headings (level, exact title, order) and fixed table layouts come from
// the profile. Endpoint sections (MD.060 section 2) and table entries
// (MD.070 section 5 after 5.1) are product instances: their titles follow a
// numbering pattern and their content varies. Headings titled
// "Extension: <name>" are named profile extensions and are allowed anywhere.
// --final also rejects unfilled {{PLACEHOLDER}} tokens.
// Every "GAP:" marker must read "GAP: <what> - owner: <role> - acceptance: <condition>".
//
// Exit codes: 0 PASS, 1 FAIL, 2 NOT RUN. Structure only: a PASS does not
// prove the content is correct, approved, or consistent with the contract.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_PROFILE = resolve(here, '..', '..', '..', '..', '..', 'profiles', 'documents', 'nalsoft-structure.json');

export const ROLES = ['business-owner', 'product-owner', 'technical-owner', 'security-owner',
  'release-owner', 'operations-owner', 'dev-brain-maintainer'];

export const KINDS = {
  md060: {
    source: /MD060/,
    title: /^.+ [—-] API Design \(MD\.060\)$/,
    instanceParent: { level: 1, title: '2. Endpoint Contracts' },
    fixedInArea: [],
    instancePatterns: { 2: /^2\.\d+ \S/, 3: /^2\.\d+\.\d+[a-z]? \S/ },
  },
  md070: {
    source: /MD070/,
    title: /^.+ [—-] Database Design \(MD\.070\)$/,
    instanceParent: { level: 2, title: '5. Table catalog' },
    fixedInArea: [/^5\.1 Table inventory$/],
    instancePatterns: { 3: /^5\.\d+ \S/, 4: /\S/ },
  },
};

const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

export function parseMarkdown(text) {
  const lines = text.split(/\r?\n/);
  const headings = [];
  const tables = [];
  let fence = null;
  let current = null; // current heading title (null before the first heading after the title)
  let seenTitle = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (f) {
      if (fence === null) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      const heading = { level: h[1].length, title: norm(h[2]), line: i + 1 };
      headings.push(heading);
      if (!seenTitle && heading.level === 1) { seenTitle = true; current = '__title__'; } else current = heading.title;
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|\s*:?-{3,}/.test(lines[i + 1])) {
      const cols = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(norm);
      tables.push({ key: current ?? '__title__', columns: cols, line: i + 1 });
      i += 1;
    }
  }
  return { headings, tables, lines };
}

export function loadContract(profile, kind) {
  const spec = KINDS[kind];
  if (!spec) throw new Error(`Unknown kind "${kind}". Use md060 or md070.`);
  const doc = (profile.documents || []).find((d) => spec.source.test(d.sourcePath));
  if (!doc) throw new Error(`Profile has no document matching ${spec.source}.`);
  const titleHeading = doc.headings[0];
  const fixed = [];
  let inArea = false;
  for (const h of doc.headings.slice(1)) {
    const t = norm(h.title);
    if (h.level <= spec.instanceParent.level) inArea = false;
    if (h.level === spec.instanceParent.level && t === spec.instanceParent.title) {
      fixed.push({ level: h.level, title: t });
      inArea = true;
      continue;
    }
    if (inArea) {
      if (spec.fixedInArea.some((re) => re.test(t))) fixed.push({ level: h.level, title: t });
      continue;
    }
    fixed.push({ level: h.level, title: t });
  }
  const fixedTitles = new Set(fixed.map((f) => f.title));
  const instanceTitles = new Set();
  inArea = false;
  for (const h of doc.headings.slice(1)) {
    const t = norm(h.title);
    if (h.level <= spec.instanceParent.level) inArea = t === spec.instanceParent.title && h.level === spec.instanceParent.level;
    else if (inArea && !fixedTitles.has(t)) instanceTitles.add(t);
  }
  const tables = [];
  for (const t of doc.tables) {
    const path = t.section.map(norm);
    if (path.some((p) => instanceTitles.has(p))) continue;
    const last = path[path.length - 1];
    const key = last === norm(titleHeading.title) ? '__title__' : last;
    tables.push({ key, columns: t.columns.map(norm) });
  }
  return { kind, spec, title: norm(titleHeading.title), fixed, tables, sha256: doc.sha256, sourcePath: doc.sourcePath };
}

export function checkDocument(text, contract, opts = {}) {
  const { spec } = contract;
  const findings = [];
  const add = (code, detail, line = null) => findings.push({ code, detail, line });
  const { headings, tables, lines } = parseMarkdown(text);

  if (!headings.length || headings[0].level !== 1 || !spec.title.test(headings[0].title)) {
    add('TITLE', `First heading must be H1 "<Application> ${contract.kind === 'md060' ? '— API Design (MD.060)' : '- Database Design (MD.070)'}".`, headings[0] && headings[0].line);
  }

  const fixedTitles = new Set(contract.fixed.map((f) => f.title));
  const seq = [];
  let inArea = false;
  let instances = 0;
  for (const h of headings.slice(1)) {
    if (/^Extension: \S/.test(h.title)) continue;
    if (h.level <= spec.instanceParent.level) {
      inArea = h.level === spec.instanceParent.level && h.title === spec.instanceParent.title;
      seq.push(h);
      continue;
    }
    if (inArea && !fixedTitles.has(h.title)) {
      instances += 1;
      const pattern = spec.instancePatterns[h.level];
      if (!pattern) add('INSTANCE_LEVEL', `Heading level ${h.level} is not used for instances here: "${h.title}".`, h.line);
      else if (!pattern.test(h.title)) add('INSTANCE_NUMBERING', `Instance heading "${h.title}" does not match ${pattern}.`, h.line);
      continue;
    }
    seq.push(h);
  }
  if (instances === 0) add('NO_INSTANCES', `"${spec.instanceParent.title}" has no instance sections.`);

  // Compare the fixed heading sequence exactly (level, title, order).
  const expected = contract.fixed.map((f) => `${f.level}|${f.title}`);
  const actual = seq.map((h) => `${h.level}|${h.title}`);
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  for (const e of expected) if (!actualSet.has(e)) add('MISSING_SECTION', `Missing heading H${e.split('|')[0]} "${e.split('|')[1]}".`);
  for (const h of seq) {
    if (!expectedSet.has(`${h.level}|${h.title}`)) add('UNEXPECTED_SECTION', `Heading H${h.level} "${h.title}" is not in the profile. Prefix it "Extension: " if it is a named extension.`, h.line);
  }
  const common = actual.filter((a) => expectedSet.has(a));
  const expectedCommon = expected.filter((e) => actualSet.has(e));
  if (common.join('\n') !== expectedCommon.join('\n')) add('SECTION_ORDER', 'Fixed headings are present but out of profile order.');

  // Fixed table layouts: profile tables per section must appear in order (extra tables allowed).
  const byKey = new Map();
  for (const t of tables) {
    if (!byKey.has(t.key)) byKey.set(t.key, []);
    byKey.get(t.key).push(t);
  }
  const wanted = new Map();
  for (const t of contract.tables) {
    if (!wanted.has(t.key)) wanted.set(t.key, []);
    wanted.get(t.key).push(t.columns);
  }
  for (const [key, list] of wanted) {
    const have = (byKey.get(key) || []).map((t) => t.columns.join(' | '));
    let pos = 0;
    for (const cols of list) {
      const target = cols.join(' | ');
      const found = have.indexOf(target, pos);
      if (found === -1) add('TABLE_LAYOUT', `Section "${key === '__title__' ? 'document header' : key}" needs a table with columns: ${target}.`);
      else pos = found + 1;
    }
  }

  lines.forEach((l, idx) => {
    if (opts.final && /\{\{[^}]+\}\}/.test(l)) add('UNFILLED_PLACEHOLDER', l.trim().slice(0, 80), idx + 1);
    for (const m of l.matchAll(/GAP:([^|]*)/g)) {
      const text = `GAP:${m[1]}`.trim();
      const g = /^GAP: .+ - owner: ([a-z-]+) - acceptance: .+$/.exec(text);
      if (!g || !ROLES.includes(g[1])) {
        if (opts.final || !/\{\{/.test(text)) add('MALFORMED_GAP', `"${text.slice(0, 80)}" must read "GAP: <what> - owner: <role> - acceptance: <condition>" with a vocabulary role.`, idx + 1);
      }
    }
  });
  return findings;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[a.slice(2)] = true;
    else { out[a.slice(2)] = next; i += 1; }
  }
  return out;
}

function main(argv) {
  const args = parseArgs(argv);
  const profilePath = typeof args.profile === 'string' ? args.profile : DEFAULT_PROFILE;
  if (!KINDS[args.kind]) { process.stdout.write('CHECK structure: NOT RUN (use --kind md060 or md070)\nRESULT: NOT RUN\n'); return 2; }
  if (!args.file || !existsSync(args.file)) { process.stdout.write(`CHECK structure: NOT RUN (file not found: ${args.file || '(none)'})\nRESULT: NOT RUN\n`); return 2; }
  if (!existsSync(profilePath)) { process.stdout.write(`CHECK structure: NOT RUN (profile not found: ${profilePath})\nRESULT: NOT RUN\n`); return 2; }
  const contract = loadContract(JSON.parse(readFileSync(profilePath, 'utf8')), args.kind);
  const findings = checkDocument(readFileSync(args.file, 'utf8'), contract, { final: !!args.final });
  const result = findings.length ? 'FAIL' : 'PASS';
  if (args.json) {
    process.stdout.write(JSON.stringify({ result, kind: args.kind, profileSource: contract.sourcePath, findings }, null, 2) + '\n');
  } else {
    process.stdout.write(`CHECK structure (${args.kind}, profile ${contract.sourcePath}): ${result}\n`);
    for (const f of findings) process.stdout.write(`  ${f.code}${f.line ? ` line ${f.line}` : ''}: ${f.detail}\n`);
    process.stdout.write(`RESULT: ${result}\n`);
  }
  return findings.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}

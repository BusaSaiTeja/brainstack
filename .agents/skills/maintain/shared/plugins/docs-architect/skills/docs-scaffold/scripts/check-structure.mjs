#!/usr/bin/env node
// check-structure.mjs - validate a product document against its Dev Brain structure contract.
//
// Contracts come from profiles/documents/catalog.json, the captured structure profiles
// (timecapture-structure.json, nalsoft-structure.json), the profiles/documents/*.md templates,
// writer templates bound in structure-overlay.json, and catalog requiredSections.
// Zero dependencies. Node >= 20. Exit codes: 0 no FAIL, 1 FAIL, 2 usage or contract error.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.0.0';
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BRAIN_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..', '..');
export const OVERLAY_FILE = join(SCRIPT_DIR, 'structure-overlay.json');

const PLACEHOLDER_RE = /\{\{\s*([A-Z][A-Z0-9_]*)(\?)?\s*\}\}/g;

// ---------------------------------------------------------------- markdown parsing

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i += 1; continue; }
    if (s[i] === '|') { cells.push(cur.trim()); cur = ''; continue; }
    cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function isDelimiterRow(line) {
  return line.includes('|') && line.includes('-') &&
    /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line);
}

function stripCodeSpans(s) {
  return s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, ' ');
}

/** Parse ATX headings, GFM tables, links, placeholders and fence balance. Fenced content is ignored. */
export function parseMarkdown(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const headings = [];
  const tables = [];
  const links = [];
  const placeholders = [];
  const segments = []; // { line, text } prose or table-cell segments outside fences
  const stack = [];
  let fence = null;
  let unclosedFence = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fm = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (fm && fm[1][0] === fence.char && fm[1].length >= fence.len && fm[2].trim() === '') fence = null;
      continue;
    }
    if (fm && !(fm[1][0] === '`' && fm[2].includes('`'))) {
      fence = { char: fm[1][0], len: fm[1].length, line: i + 1 };
      continue;
    }
    const hm = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/.exec(line);
    if (hm) {
      const level = hm[1].length;
      const title = (hm[2] || '').trim();
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      stack.push({ level, title });
      let firstLine = null;
      for (let j = i + 1; j < lines.length; j += 1) {
        if (lines[j].trim() === '') continue;
        if (!/^ {0,3}#{1,6}(\s|$)/.test(lines[j])) firstLine = lines[j];
        break;
      }
      headings.push({ level, title, line: i + 1, firstLine });
      segments.push({ line: i + 1, text: title });
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && isDelimiterRow(lines[i + 1])) {
      const columns = splitRow(line);
      if (columns.length === splitRow(lines[i + 1]).length) {
        const rows = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim() !== '' && lines[j].includes('|') &&
          !/^ {0,3}(`{3,}|~{3,}|#{1,6}\s)/.test(lines[j])) {
          rows.push({ line: j + 1, cells: splitRow(lines[j]) });
          j += 1;
        }
        tables.push({ line: i + 1, section: stack.map((h) => h.title), columns, rows: rows.map((r) => r.cells), rowLines: rows.map((r) => r.line) });
        for (const c of columns) segments.push({ line: i + 1, text: c });
        for (const r of rows) for (const c of r.cells) segments.push({ line: r.line, text: c });
        i = j - 1;
        continue;
      }
    }
    segments.push({ line: i + 1, text: line });
  }
  if (fence) unclosedFence = fence.line;
  for (const seg of segments) {
    for (const m of seg.text.matchAll(PLACEHOLDER_RE)) placeholders.push({ line: seg.line, name: m[1] });
    const prose = stripCodeSpans(seg.text);
    for (const m of prose.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) links.push({ line: seg.line, target: m[1] });
  }
  return { lines, headings, tables, links, placeholders, segments, unclosedFence };
}

// ---------------------------------------------------------------- normalization and matching

function normPart(s) {
  return String(s)
    .replace(/\*\*|__/g, '')
    .replace(/`/g, '')
    .replace(/[‒-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeText(s) {
  return normPart(s).trim();
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Compile a title template. {{NAME}} matches non-empty text, {{NAME?}} matches optional text, bound params match literally. */
export function compileTemplate(template, params = {}, opts = {}) {
  const src = String(template);
  let re = '';
  let last = 0;
  const names = [];
  for (const m of src.matchAll(PLACEHOLDER_RE)) {
    re += escapeRe(normPart(src.slice(last, m.index)));
    const name = m[1];
    names.push(name);
    if (Object.prototype.hasOwnProperty.call(params, name)) re += escapeRe(normalizeText(params[name]));
    else re += m[2] ? '(.*?)' : '(.+?)';
    last = m.index + m[0].length;
  }
  re += escapeRe(normPart(src.slice(last)));
  re = re.replace(/^(\\s|\s)+/, '').replace(/\s+$/, '');
  const prefix = opts.allowNumberPrefix ? '(?:\\d+(?:\\.\\d+)*\\.?\\s+)?' : '';
  return { template: src, names, regex: new RegExp(`^${prefix}${re.trim()}$`, 'u') };
}

function matches(compiled, text) {
  return compiled.regex.test(normalizeText(text));
}

/** GitHub-style heading anchor for one title (without duplicate suffix). */
export function githubSlug(title) {
  return String(title)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-');
}

export function headingAnchors(headings) {
  const seen = new Map();
  const out = new Set();
  for (const h of headings) {
    const base = githubSlug(h.title);
    const n = seen.get(base) || 0;
    out.add(n === 0 ? base : `${base}-${n}`);
    seen.set(base, n + 1);
  }
  return out;
}

function substitute(template, params = {}) {
  return String(template).replace(PLACEHOLDER_RE, (all, name, opt, offset, whole) => {
    const has = Object.prototype.hasOwnProperty.call(params, name);
    if (!opt) return has ? String(params[name]) : all;
    if (!has || String(params[name]) === '') return '';
    const prev = whole[offset - 1];
    return (prev && !/\s/.test(prev) ? ' ' : '') + String(params[name]);
  });
}

function outputRegex(pattern) {
  const parts = String(pattern).split(/\{\{\s*[A-Z][A-Z0-9_]*\s*\}\}/);
  return new RegExp(`(?:^|/)${parts.map(escapeRe).join('[^/]+')}$`);
}

// ---------------------------------------------------------------- contract loading

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function loadContext(brainRoot = DEFAULT_BRAIN_ROOT, overlayFile = OVERLAY_FILE) {
  const docsDir = join(brainRoot, 'profiles', 'documents');
  const catalogPath = join(docsDir, 'catalog.json');
  if (!existsSync(catalogPath)) throw new ContractError(`catalog not found: ${catalogPath}`);
  return { brainRoot, docsDir, catalog: readJson(catalogPath), overlay: readJson(overlayFile), profiles: new Map() };
}

class ContractError extends Error {}

function loadProfile(ctx, name) {
  if (!ctx.profiles.has(name)) {
    const p = join(ctx.docsDir, name);
    if (!existsSync(p)) throw new ContractError(`structure profile not found: ${p}`);
    ctx.profiles.set(name, readJson(p));
  }
  return ctx.profiles.get(name);
}

function findArtifact(ctx, kind) {
  const a = ctx.catalog.artifacts.find((x) => x.id === kind);
  if (!a) throw new ContractError(`unknown kind "${kind}"; run "kinds" to list catalog artifact IDs`);
  return a;
}

function contractFromProfileDoc(docEntry, overlayProfile) {
  const docOverlay = overlayProfile?.documents?.[docEntry.sourcePath] || {};
  const tpl = (t) => overlayProfile?.templates?.[t] ?? t;
  const groups = (docOverlay.repeatGroups || []).map((g) => ({
    ...g, sourceRe: new RegExp(g.sourcePattern, 'u'), re: new RegExp(g.pattern, 'u'),
  }));
  const items = [];
  const stack = [];
  const instanceOf = new Map();
  let inGroup = null;
  for (const h of docEntry.headings) {
    while (stack.length && stack[stack.length - 1].level >= h.level) stack.pop();
    const parent = stack.length ? stack[stack.length - 1].title : null;
    stack.push(h);
    if (inGroup && h.level > inGroup.level) continue;
    inGroup = null;
    const g = groups.find((x) => x.level === h.level && x.parent === parent && x.sourceRe.test(h.title));
    if (g) {
      instanceOf.set(h.title, g);
      inGroup = { level: h.level };
      if (!items.some((it) => it.group === g)) items.push({ type: 'group', group: g, level: g.level });
      continue;
    }
    items.push({ type: 'heading', level: h.level, template: tpl(h.title), source: h.title });
  }
  const tables = [];
  for (const t of docEntry.tables) {
    const gi = t.section.findIndex((s) => instanceOf.has(s));
    if (gi >= 0) {
      const g = instanceOf.get(t.section[gi]);
      if (g.instanceTables !== 'each') continue;
      tables.push({ section: t.section.map((s, i) => (i === gi ? { group: g } : tpl(s))), columns: t.columns.map(tpl) });
      continue;
    }
    tables.push({ section: t.section.map(tpl), columns: t.columns.map(tpl) });
  }
  const controlFields = docEntry.documentControlFields || [];
  const control = controlFields.length && tables.length && tables[0].section.length === 1 && tables[0].columns.length === 2
    ? { table: tables[0], fields: controlFields } : null;
  return { items, tables, control, idRules: docOverlay.idRules || [], literal: !overlayProfile };
}

function contractFromTemplateText(text) {
  const parsed = parseMarkdown(text);
  const items = [];
  const stack = [];
  const groupByTitle = new Map();
  for (const h of parsed.headings) {
    while (stack.length && stack[stack.length - 1].level >= h.level) stack.pop();
    stack.push(h);
    if (h.level >= 2 && /\{\{/.test(h.title)) {
      const compiled = compileTemplate(h.title);
      const g = { level: h.level, re: compiled.regex, normalized: true, min: 1, instanceTables: 'each', display: h.title, skeleton: null };
      groupByTitle.set(h.title, g);
      items.push({ type: 'group', group: g, level: h.level });
      continue;
    }
    items.push({ type: 'heading', level: h.level, template: h.title, source: h.title });
  }
  const tables = parsed.tables.map((t) => ({
    section: t.section.map((s) => (groupByTitle.has(s) ? { group: groupByTitle.get(s) } : s)),
    columns: t.columns,
  }));
  const first = parsed.tables[0];
  const control = first && first.section.length === 1 && first.columns.length === 2 && first.rows.length
    ? { table: tables[0], fields: first.rows.map((r) => r[0]) } : null;
  return { items, tables, control, idRules: [], literal: false };
}

function contractFromSections(sections) {
  const items = [{ type: 'heading', level: 1, template: '{{DOCUMENT_TITLE}}', source: '(document title)' }];
  for (const s of sections) items.push({ type: 'heading', level: 2, template: s, source: s, allowNumberPrefix: !/^\d+\./.test(s) });
  return { items, tables: [], control: null, idRules: [], literal: false };
}

function selectOutput(patterns, filePath) {
  if (!filePath) return null;
  const p = filePath.replace(/\\/g, '/');
  return patterns.find((o) => outputRegex(o).test(p)) || null;
}

/**
 * Resolve the structure contract for a catalog kind and a document path.
 * opts: { file, template, output } - output selects one catalog output pattern or basename explicitly.
 */
export function resolveContract(ctx, kind, opts = {}) {
  const artifact = findArtifact(ctx, kind);
  const outputs = artifact.outputs || [];
  const notes = [];
  const pick = (patterns) => {
    if (opts.output) {
      const o = patterns.find((x) => x === opts.output || basename(x) === opts.output || outputRegex(x).test(opts.output));
      if (!o) throw new ContractError(`output "${opts.output}" is not an output of kind "${kind}"`);
      return o;
    }
    const o = selectOutput(patterns, opts.file);
    if (o) return o;
    if (opts.file) notes.push({ severity: 'warning', code: 'W_OUTPUT_GUESS', line: 0, message: `path does not match a default output of "${kind}"; using the "${patterns[0]}" structure. Confirm the project path mapping.` });
    return patterns[0];
  };
  let base;
  let source;
  let output = null;
  if (opts.template) {
    base = contractFromTemplateText(readFileSync(opts.template, 'utf8'));
    source = { type: 'template', path: opts.template, absPath: opts.template };
    output = outputs.length ? pick(outputs) : null;
  } else if (artifact.structureSource?.profile) {
    const profile = loadProfile(ctx, artifact.structureSource.profile);
    let sourcePath = artifact.structureSource.document;
    if (artifact.structureSource.directory) {
      if (!opts.output && opts.file) {
        output = outputs.find((o) => basename(o) === basename(opts.file));
        if (!output) throw new ContractError(`${basename(opts.file)} is not a file of "${kind}"; expected one of ${outputs.map((o) => basename(o)).join(', ')}`);
      } else output = pick(outputs);
      sourcePath = artifact.structureSource.directory + basename(output);
    } else {
      output = pick(outputs);
    }
    const docEntry = profile.documents.find((d) => d.sourcePath === sourcePath);
    if (!docEntry) throw new ContractError(`profile ${artifact.structureSource.profile} has no document ${sourcePath}`);
    const overlayProfile = ctx.overlay.profiles?.[profile.profileId];
    base = contractFromProfileDoc(docEntry, overlayProfile);
    source = { type: 'profile', profile: artifact.structureSource.profile, document: sourcePath, sha256: docEntry.sha256 };
    if (!overlayProfile) notes.push({ severity: 'warning', code: 'W_NO_OVERLAY', line: 0, message: `no parameter overlay for ${profile.profileId}; source headings are compared literally. Writer adaptation is pending for this profile.` });
  } else if (artifact.structureSource?.template) {
    let template = artifact.structureSource.template;
    const supp = (artifact.supplementaryTemplates || []).find((s) => opts.output ? (s.output === opts.output || basename(s.output) === opts.output) : (opts.file && outputRegex(s.output).test(opts.file.replace(/\\/g, '/'))));
    if (supp) { template = supp.template; output = supp.output; } else { output = opts.output ? pick(outputs) : (selectOutput(outputs, opts.file) || outputs[0]); }
    const path = join(ctx.docsDir, template);
    base = contractFromTemplateText(readFileSync(path, 'utf8'));
    source = { type: 'template', path: relative(ctx.brainRoot, path).replace(/\\/g, '/'), absPath: path };
  } else if (ctx.overlay.kindTemplates?.[kind]) {
    const map = ctx.overlay.kindTemplates[kind];
    output = pick(Object.keys(map));
    const path = join(ctx.brainRoot, map[output]);
    if (!existsSync(path)) throw new ContractError(`writer template missing: ${map[output]}`);
    base = contractFromTemplateText(readFileSync(path, 'utf8'));
    source = { type: 'template', path: map[output], absPath: path };
  } else if ((artifact.requiredSections || []).length) {
    base = contractFromSections(artifact.requiredSections);
    source = { type: 'requiredSections', kind };
    output = outputs.length ? pick(outputs) : null;
  } else {
    throw new ContractError(`kind "${kind}" has no structure contract`);
  }
  return { ...base, kind, ownerSkill: artifact.ownerSkill, outputs, output, source, notes };
}

// ---------------------------------------------------------------- checking

const CATEGORY = {
  E_HEADING_MISSING: 'headings', E_HEADING_ORDER: 'headings', E_HEADING_LEVEL: 'headings', W_EXTENSION: 'headings',
  E_REPEAT_MIN: 'repeat-blocks', E_GROUP_NUMBER: 'repeat-blocks', W_GROUP_NUMBER: 'repeat-blocks', E_PAGE_ID: 'repeat-blocks',
  E_TABLE_MISSING: 'tables', E_TABLE_COLUMNS: 'tables',
  E_CONTROL_FIELD: 'document-control', E_CONTROL_ORDER: 'document-control', W_CONTROL_EXTRA: 'document-control',
  E_ID_PATTERN: 'ids', E_ID_DUPLICATE: 'ids',
  E_LINK: 'links', E_ANCHOR: 'links',
  E_PLACEHOLDER: 'completeness', W_PLACEHOLDER: 'completeness', E_UNFINISHED: 'completeness',
  E_GAP_FORMAT: 'gaps', W_GAP_FORMAT: 'gaps',
  E_PATH: 'paths', E_FILE_MISSING: 'paths', E_FILE_UNKNOWN: 'paths', W_COMPETING_FILE: 'paths', W_OUTPUT_GUESS: 'paths',
  E_FENCE: 'fences', W_NO_OVERLAY: 'contract',
};
const CATEGORIES = ['headings', 'repeat-blocks', 'tables', 'document-control', 'ids', 'links', 'completeness', 'gaps', 'paths', 'fences', 'contract'];

function headingMatcher(item, params) {
  return compileTemplate(item.template, params, { allowNumberPrefix: item.allowNumberPrefix });
}

function sectionKey(section) {
  return section.map((s) => normalizeText(s)).join(' > ');
}

function checkHeadings(contract, parsed, params, findings) {
  const actual = parsed.headings;
  const used = new Set();
  const instances = new Map();
  let i = 0;
  const items = contract.items.map((it) => (it.type === 'heading' ? { ...it, matcher: headingMatcher(it, params) } : it));
  for (let k = 0; k < items.length; k += 1) {
    const e = items[k];
    if (e.type === 'heading') {
      let found = -1;
      for (let j = i; j < actual.length; j += 1) if (!used.has(j) && matches(e.matcher, actual[j].title)) { found = j; break; }
      if (found < 0) {
        let earlier = -1;
        for (let j = 0; j < i; j += 1) if (!used.has(j) && matches(e.matcher, actual[j].title)) { earlier = j; break; }
        if (earlier >= 0) {
          used.add(earlier);
          findings.push({ severity: 'error', code: 'E_HEADING_ORDER', line: actual[earlier].line, message: `heading out of order: "${e.template}" must follow the preceding required headings` });
        } else {
          findings.push({ severity: 'error', code: 'E_HEADING_MISSING', line: 0, message: `missing ${'#'.repeat(e.level)} "${e.template}"` });
        }
        continue;
      }
      if (actual[found].level !== e.level) {
        findings.push({ severity: 'error', code: 'E_HEADING_LEVEL', line: actual[found].line, message: `"${actual[found].title}" is level ${actual[found].level}; required level ${e.level}` });
      }
      used.add(found);
      i = found + 1;
      continue;
    }
    const g = e.group;
    let end = actual.length;
    const next = items.slice(k + 1).find((x) => x.type === 'heading');
    if (next) for (let j = i; j < actual.length; j += 1) if (matches(next.matcher, actual[j].title)) { end = j; break; }
    const inst = [];
    let inInstance = false;
    for (let j = i; j < end; j += 1) {
      const h = actual[j];
      if (h.level === g.level && g.re.test(normalizeText(h.title))) { inst.push(j); used.add(j); inInstance = true; continue; }
      if (h.level <= g.level) { inInstance = false; continue; }
      if (inInstance) used.add(j);
    }
    instances.set(g, inst.map((j) => actual[j]));
    if (inst.length < (g.min ?? 1)) {
      findings.push({ severity: 'error', code: 'E_REPEAT_MIN', line: 0, message: `repeat block "${g.display}" needs at least ${g.min ?? 1} instance(s); found ${inst.length}` });
    }
    const nums = inst.map((j) => { const m = g.re.exec(normalizeText(actual[j].title)); return m && m[1] ? Number(m[1]) : null; });
    if (nums.every((n) => n !== null) && nums.length) {
      for (let x = 1; x < nums.length; x += 1) {
        if (nums[x] <= nums[x - 1]) findings.push({ severity: 'error', code: 'E_GROUP_NUMBER', line: actual[inst[x]].line, message: `block number ${nums[x]} repeats or decreases; numbers are immutable and append-only` });
        else if (nums[x] !== nums[x - 1] + 1) findings.push({ severity: 'warning', code: 'W_GROUP_NUMBER', line: actual[inst[x]].line, message: `block number jumps from ${nums[x - 1]} to ${nums[x]}; withdrawn blocks keep their number` });
      }
      if (nums[0] !== 1) findings.push({ severity: 'warning', code: 'W_GROUP_NUMBER', line: actual[inst[0]].line, message: `first block number is ${nums[0]}, not 1` });
    }
    if (g.idLine) {
      const idRe = new RegExp(g.idLine.pattern, 'u');
      const seen = new Map();
      inst.forEach((j, x) => {
        const h = actual[j];
        const spans = [...String(h.firstLine || '').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
        const hit = spans.map((s) => idRe.exec(s)).find(Boolean);
        if (!hit) {
          if (!/\{\{/.test(h.firstLine || '')) findings.push({ severity: 'error', code: 'E_PAGE_ID', line: h.line, message: `"${h.title}" must start with its stable ID code span (pattern ${g.idLine.pattern})` });
          return;
        }
        if (seen.has(hit[0])) findings.push({ severity: 'error', code: 'E_PAGE_ID', line: h.line, message: `stable ID ${hit[0]} repeats (first at line ${seen.get(hit[0])})` });
        seen.set(hit[0], h.line);
        if (g.idLine.matchNumber && nums[x] !== null && Number(hit[2]) !== nums[x]) {
          findings.push({ severity: 'error', code: 'E_PAGE_ID', line: h.line, message: `stable ID ${hit[0]} does not match block number ${nums[x]}` });
        }
      });
    }
    i = end;
  }
  actual.forEach((h, j) => {
    if (!used.has(j)) findings.push({ severity: 'warning', code: 'W_EXTENSION', line: h.line, message: `heading "${h.title}" is not in the contract; keep it only as a named profile extension` });
  });
  return { instances, items };
}

function columnsEqual(expected, actual, params) {
  if (expected.length !== actual.length) return false;
  return expected.every((c, i) => matches(compileTemplate(c, params), actual[i]));
}

function checkTables(contract, parsed, params, instances, findings) {
  const used = new Set();
  const matchedFor = new Map();
  const expanded = [];
  for (const t of contract.tables) {
    const gi = t.section.findIndex((s) => typeof s === 'object');
    if (gi < 0) { expanded.push({ t, section: t.section.map((s) => compileTemplate(s, params)) }); continue; }
    for (const h of instances.get(t.section[gi].group) || []) {
      expanded.push({ t, section: t.section.map((s, i) => (i === gi ? { regex: new RegExp(`^${escapeRe(normalizeText(h.title))}$`, 'u') } : compileTemplate(s, params))) });
    }
  }
  for (const { t, section } of expanded) {
    const cands = parsed.tables.map((a, idx) => ({ a, idx })).filter(({ a, idx }) => !used.has(idx) &&
      a.section.length === section.length && section.every((m, i) => m.regex.test(normalizeText(a.section[i]))));
    const exact = cands.find(({ a }) => columnsEqual(t.columns, a.columns, params));
    if (exact) { used.add(exact.idx); matchedFor.set(t, exact.a); continue; }
    const where = t.section.map((s) => (typeof s === 'object' ? s.group.display : s)).join(' > ');
    if (cands.length) {
      findings.push({ severity: 'error', code: 'E_TABLE_COLUMNS', line: cands[0].a.line, message: `table under "${where}" has columns [${cands[0].a.columns.join(' | ')}]; required [${t.columns.join(' | ')}]` });
    } else {
      findings.push({ severity: 'error', code: 'E_TABLE_MISSING', line: 0, message: `missing table under "${where}" with columns [${t.columns.join(' | ')}]` });
    }
  }
  return matchedFor;
}

function checkControl(contract, matchedFor, findings) {
  if (!contract.control) return false;
  const table = matchedFor.get(contract.control.table);
  if (!table) return true;
  const actual = table.rows.map((r) => normalizeText(r[0] || ''));
  let p = 0;
  const hit = new Set();
  for (const f of contract.control.fields) {
    const want = normalizeText(f);
    const at = actual.indexOf(want, p);
    if (at >= 0) { hit.add(at); p = at + 1; continue; }
    const anywhere = actual.indexOf(want);
    if (anywhere >= 0) { hit.add(anywhere); findings.push({ severity: 'error', code: 'E_CONTROL_ORDER', line: table.rowLines[anywhere], message: `document-control field "${f}" is out of order` }); }
    else findings.push({ severity: 'error', code: 'E_CONTROL_FIELD', line: table.line, message: `document-control field "${f}" is missing` });
  }
  actual.forEach((v, i) => { if (!hit.has(i)) findings.push({ severity: 'warning', code: 'W_CONTROL_EXTRA', line: table.rowLines[i], message: `extra document-control field "${table.rows[i][0]}"` }); });
  return true;
}

function checkIds(contract, parsed, params, findings) {
  for (const rule of contract.idRules) {
    const re = new RegExp(rule.pattern, 'u');
    const seen = new Map();
    for (const t of parsed.tables) {
      if (!columnsEqual(rule.columns, t.columns, params)) continue;
      const col = t.columns.findIndex((c) => normalizeText(c) === normalizeText(rule.column));
      t.rows.forEach((r, i) => {
        const raw = String(r[col] ?? '').replace(/\*\*|`/g, '').trim();
        if (/\{\{/.test(raw)) return;
        if (!re.test(raw)) findings.push({ severity: 'error', code: 'E_ID_PATTERN', line: t.rowLines[i], message: `ID "${raw}" does not match ${rule.pattern}` });
        else if (seen.has(raw)) findings.push({ severity: 'error', code: 'E_ID_DUPLICATE', line: t.rowLines[i], message: `ID ${raw} repeats (first at line ${seen.get(raw)})` });
        else seen.set(raw, t.rowLines[i]);
      });
    }
  }
  return contract.idRules.length > 0;
}

const anchorCache = new Map();
function anchorsOf(path) {
  if (!anchorCache.has(path)) anchorCache.set(path, headingAnchors(parseMarkdown(readFileSync(path, 'utf8')).headings));
  return anchorCache.get(path);
}

function checkLinks(parsed, filePath, findings) {
  const dir = dirname(filePath);
  const own = headingAnchors(parsed.headings);
  for (const l of parsed.links) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(l.target) || /\{\{/.test(l.target)) continue;
    const [rawPath, anchor] = l.target.split('#');
    let target = filePath;
    if (rawPath) {
      let decoded = rawPath;
      try { decoded = decodeURIComponent(rawPath); } catch { /* keep raw */ }
      target = resolve(dir, decoded);
      if (!existsSync(target)) { findings.push({ severity: 'error', code: 'E_LINK', line: l.line, message: `link target not found: ${l.target}` }); continue; }
    }
    if (anchor === undefined || anchor === '') continue;
    let anchors = null;
    if (!rawPath) anchors = own;
    else if (/\.md$/i.test(target) && statSync(target).isFile()) anchors = anchorsOf(target);
    if (anchors && !anchors.has(anchor.toLowerCase())) findings.push({ severity: 'error', code: 'E_ANCHOR', line: l.line, message: `anchor not found: ${l.target}` });
  }
}

function checkCompleteness(parsed, ready, findings) {
  if (parsed.placeholders.length) {
    const lines = [...new Set(parsed.placeholders.map((p) => p.line))];
    findings.push({ severity: ready ? 'error' : 'warning', code: ready ? 'E_PLACEHOLDER' : 'W_PLACEHOLDER', line: lines[0], message: `${parsed.placeholders.length} unresolved placeholder(s) on lines ${lines.slice(0, 8).join(', ')}${lines.length > 8 ? ', ...' : ''}` });
  }
  for (const seg of parsed.segments) {
    const prose = stripCodeSpans(seg.text);
    if (ready && /\b(TODO|TBD|FIXME)\b|lorem ipsum/i.test(prose)) findings.push({ severity: 'error', code: 'E_UNFINISHED', line: seg.line, message: 'unfinished marker (TODO, TBD, FIXME or lorem ipsum)' });
    let idx = prose.indexOf('GAP:');
    while (idx >= 0) {
      const tail = prose.slice(idx);
      if (!/^GAP:\s*\S.*?\bowner:\s*\S.*?\bacceptance:\s*\S/i.test(tail)) {
        findings.push({ severity: ready ? 'error' : 'warning', code: ready ? 'E_GAP_FORMAT' : 'W_GAP_FORMAT', line: seg.line, message: 'GAP marker needs "GAP: <what> - owner: <role> - acceptance: <condition>"' });
      }
      idx = prose.indexOf('GAP:', idx + 4);
    }
  }
}

function readRouting(root) {
  const readme = join(root, 'docs', 'README.md');
  if (!existsSync(readme)) return [];
  const parsed = parseMarkdown(readFileSync(readme, 'utf8'));
  const rows = [];
  for (const t of parsed.tables) {
    const cols = t.columns.map(normalizeText);
    const k = cols.indexOf('artifact id');
    const p = cols.indexOf('authoritative path');
    if (k < 0 || p < 0) continue;
    for (const r of t.rows) {
      const kind = String(r[k] || '').replace(/`/g, '').trim();
      for (const m of String(r[p] || '').matchAll(/`([^`]+)`/g)) rows.push({ kind, path: m[1].trim().replace(/\\/g, '/').replace(/\/$/, '') });
    }
  }
  return rows;
}

function exactOutputRegex(pattern) {
  return new RegExp(`^${String(pattern).split(/\{\{\s*[A-Z][A-Z0-9_]*\s*\}\}/).map(escapeRe).join('[^/]+')}$`);
}

function checkPath(contract, filePath, root, findings) {
  const rel = relative(root, filePath).replace(/\\/g, '/');
  const patterns = contract.output ? [contract.output] : contract.outputs;
  if (patterns.some((o) => exactOutputRegex(o).test(rel))) return 'default';
  const routed = readRouting(root).filter((r) => r.kind === contract.kind);
  if (routed.some((r) => r.path === rel)) return 'mapped';
  findings.push({ severity: 'error', code: 'E_PATH', line: 0, message: `"${rel}" is neither a default output (${patterns.join(', ')}) nor mapped for "${contract.kind}" in docs/README.md` });
  return 'fail';
}

function summarize(findings, notRun, notApplicable) {
  return CATEGORIES.map((name) => {
    const f = findings.filter((x) => (CATEGORY[x.code] || 'contract') === name);
    const errors = f.filter((x) => x.severity === 'error').length;
    const warnings = f.length - errors;
    if (errors) return { name, result: 'FAIL', detail: `${errors} error(s), ${warnings} warning(s)` };
    if (notRun[name]) return { name, result: 'NOT RUN', detail: notRun[name] };
    if (notApplicable[name]) return { name, result: 'NOT APPLICABLE', detail: notApplicable[name] };
    return { name, result: 'PASS', detail: warnings ? `${warnings} warning(s)` : 'no findings' };
  });
}

/** Check one document text against a resolved contract. opts: { filePath, root, params, ready, links } */
export function checkDocument(text, contract, opts = {}) {
  const params = opts.params || {};
  const findings = [...(contract.notes || [])];
  const parsed = parseMarkdown(text);
  const notRun = {};
  const notApplicable = {};
  if (parsed.unclosedFence) findings.push({ severity: 'error', code: 'E_FENCE', line: parsed.unclosedFence, message: 'code fence is not closed' });
  const { instances } = checkHeadings(contract, parsed, params, findings);
  if (!contract.items.some((it) => it.type === 'group')) notApplicable['repeat-blocks'] = 'contract has no repeat blocks';
  const matchedFor = checkTables(contract, parsed, params, instances, findings);
  if (!contract.tables.length) notApplicable.tables = 'contract has no required tables';
  if (!checkControl(contract, matchedFor, findings)) notApplicable['document-control'] = 'contract has no document-control fields';
  if (!checkIds(contract, parsed, params, findings)) notApplicable.ids = 'contract has no ID rules';
  if (opts.links === false) notRun.links = 'disabled by --no-links';
  else if (!opts.filePath) notRun.links = 'no file path supplied';
  else checkLinks(parsed, opts.filePath, findings);
  checkCompleteness(parsed, Boolean(opts.ready), findings);
  if (opts.root && opts.filePath) checkPath(contract, opts.filePath, opts.root, findings);
  else if (!opts.skipPathCheck) notRun.paths = 'no --root supplied';
  if (!findings.some((f) => CATEGORY[f.code] === 'contract')) notApplicable.contract = 'contract resolved without notes';
  const checks = summarize(findings, notRun, notApplicable);
  const overall = checks.some((c) => c.result === 'FAIL') ? 'FAIL' : 'PASS';
  return { overall, checks, findings, headingCount: parsed.headings.length, tableCount: parsed.tables.length };
}

export function checkFile(ctx, kind, filePath, opts = {}) {
  if (!/\.md$/i.test(filePath)) throw new ContractError(`not a Markdown document: ${filePath}`);
  const contract = resolveContract(ctx, kind, { file: filePath, template: opts.template, output: opts.output });
  const result = checkDocument(readFileSync(filePath, 'utf8'), contract, { ...opts, filePath });
  return { kind, file: filePath, source: contract.source, output: contract.output, ...result };
}

/** Check a directory-based kind (architecture): every output file must exist and validate. */
export function checkDirectory(ctx, kind, dir, opts = {}) {
  const artifact = findArtifact(ctx, kind);
  if (!artifact.structureSource?.directory) throw new ContractError(`kind "${kind}" is not a directory kind`);
  const results = [];
  const dirFindings = [];
  const expected = artifact.outputs.map((o) => basename(o));
  for (const name of expected) {
    const p = join(dir, name);
    if (!existsSync(p)) { dirFindings.push({ severity: 'error', code: 'E_FILE_MISSING', line: 0, message: `missing chapter file ${name}` }); continue; }
    results.push(checkFile(ctx, kind, p, { ...opts, skipPathCheck: true }));
  }
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      if (/\.md$/i.test(f) && !expected.includes(f)) dirFindings.push({ severity: 'warning', code: 'W_COMPETING_FILE', line: 0, message: `${f} is not in the chapter set; do not keep a competing architecture document here` });
    }
  }
  if (opts.root) {
    const rel = relative(opts.root, dir).replace(/\\/g, '/').replace(/\/$/, '');
    const def = artifact.structureSource.directory.replace(/\/$/, '');
    const routed = readRouting(opts.root).some((r) => r.kind === kind && r.path === rel);
    if (rel !== def && !routed) dirFindings.push({ severity: 'error', code: 'E_PATH', line: 0, message: `"${rel}" is neither ${def} nor mapped for "${kind}" in docs/README.md` });
  }
  const dirChecks = summarize(dirFindings, opts.root ? {} : { paths: 'no --root supplied' }, {});
  const overall = dirFindings.some((f) => f.severity === 'error') || results.some((r) => r.overall === 'FAIL') ? 'FAIL' : 'PASS';
  return { kind, dir, overall, directory: { checks: dirChecks, findings: dirFindings }, files: results };
}

// ---------------------------------------------------------------- skeletons

function renderTable(t, params, control, idColumns) {
  const cols = t.columns.map((c) => substitute(c, params));
  const out = [`| ${cols.join(' | ')} |`, `|${cols.map(() => '---').join('|')}|`];
  if (control) for (const f of control.fields) out.push(`| ${f} | {{VALUE}} |`);
  else out.push(`| ${cols.map((c) => (idColumns.has(normalizeText(c)) ? '{{ID}}' : '{{VALUE}}')).join(' | ')} |`);
  return out;
}

/** Render a skeleton that satisfies the contract structurally; placeholders remain for the writer. */
export function renderSkeleton(ctx, contract, params = {}) {
  if (contract.source.type === 'template') return substitute(readFileSync(contract.source.absPath, 'utf8'), params);
  const out = [];
  const stack = [];
  const idColumns = new Set(contract.idRules.map((r) => normalizeText(r.column)));
  const emitted = new Set();
  for (const it of contract.items) {
    if (it.type === 'group') {
      const sk = it.group.skeleton || { heading: it.group.display, body: ['{{CONTENT}}'] };
      out.push(`${'#'.repeat(it.level)} ${substitute(sk.heading, params)}`, '', ...sk.body.map((b) => substitute(b, params)), '');
      while (stack.length && stack[stack.length - 1].level >= it.level) stack.pop();
      continue;
    }
    while (stack.length && stack[stack.length - 1].level >= it.level) stack.pop();
    stack.push({ level: it.level, template: it.template });
    out.push(`${'#'.repeat(it.level)} ${substitute(it.template, params)}`, '');
    const key = sectionKey(stack.map((s) => s.template));
    const tables = contract.tables.filter((t) => !emitted.has(t) && t.section.every((s) => typeof s === 'string') && sectionKey(t.section) === key);
    if (!tables.length) out.push('{{CONTENT}}', '');
    for (const t of tables) {
      emitted.add(t);
      out.push(...renderTable(t, params, contract.control && contract.control.table === t ? contract.control : null, idColumns), '');
    }
  }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

// ---------------------------------------------------------------- product docs layout

export const README_TEMPLATE = join(SCRIPT_DIR, '..', 'templates', 'product-docs', 'README.template.md');
const LEGACY_FLAT_DOCS = ['PRD.md', 'UX_FLOWS.md', 'DESIGN_SYSTEM.md', 'ARCHITECTURE.md', 'DATABASE.md', 'API.md', 'SECURITY.md', 'CODE_STYLE.md', 'TESTING.md'];

/** Create missing stage folders and docs/README.md routing. Never overwrites an existing file. */
export function scaffoldLayout(ctx, root, params = {}) {
  const docs = join(root, 'docs');
  const stages = [...new Set(ctx.catalog.artifacts.map((a) => a.stage).filter((s) => /^\d{2}-/.test(s)))].sort();
  const report = { created: [], kept: [], readme: 'kept', legacy: [] };
  for (const s of stages) {
    const d = join(docs, s);
    if (existsSync(d)) { report.kept.push(s); continue; }
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, '.gitkeep'), '');
    report.created.push(s);
  }
  const readme = join(docs, 'README.md');
  if (!existsSync(readme)) { writeFileSync(readme, substitute(readFileSync(README_TEMPLATE, 'utf8'), params)); report.readme = 'created'; }
  report.legacy = LEGACY_FLAT_DOCS.filter((f) => existsSync(join(docs, f))).map((f) => `docs/${f}`);
  return report;
}

// ---------------------------------------------------------------- CLI

function parseArgs(argv) {
  const args = { cmd: 'check', params: {}, links: true };
  const rest = [...argv];
  if (rest[0] && !rest[0].startsWith('--')) args.cmd = rest.shift();
  while (rest.length) {
    const a = rest.shift();
    const val = () => { if (!rest.length) throw new ContractError(`${a} needs a value`); return rest.shift(); };
    switch (a) {
      case '--kind': args.kind = val(); break;
      case '--file': args.file = resolve(val()); break;
      case '--dir': args.dir = resolve(val()); break;
      case '--root': args.root = resolve(val()); break;
      case '--template': args.template = resolve(val()); break;
      case '--output': args.output = val(); break;
      case '--out': args.out = resolve(val()); break;
      case '--out-dir': args.outDir = resolve(val()); break;
      case '--brain-root': args.brainRoot = resolve(val()); break;
      case '--param': {
        const v = val();
        const eq = v.indexOf('=');
        if (eq < 1) throw new ContractError(`--param expects NAME=VALUE, got "${v}"`);
        args.params[v.slice(0, eq)] = v.slice(eq + 1);
        break;
      }
      case '--ready': args.ready = true; break;
      case '--no-links': args.links = false; break;
      case '--json': args.json = true; break;
      case '--help': case '-h': args.cmd = 'help'; break;
      default: throw new ContractError(`unknown argument ${a}`);
    }
  }
  return args;
}

const USAGE = `check-structure ${VERSION}
Usage:
  node check-structure.mjs check --kind <catalog-id> --file <doc.md> [--root <project>] [--param NAME=VALUE]... [--ready] [--no-links] [--json]
  node check-structure.mjs check --kind architecture --dir <docs/03-architecture> [--root <project>] [--ready] [--json]
  node check-structure.mjs skeleton --kind <catalog-id> [--output <pattern|basename>] [--param NAME=VALUE]... [--out <file> | --out-dir <dir>]
  node check-structure.mjs layout --root <project> [--param PRODUCT_NAME=...] [--param APP_CODE=...]
  node check-structure.mjs kinds
Options: --template <file> checks against an explicit template; --brain-root <dir> locates profiles/documents.
Exit: 0 no FAIL, 1 FAIL, 2 usage or contract error.`;

function printResult(r, indent = '') {
  const lines = [`${indent}${r.file ? `file: ${r.file}` : `dir: ${r.dir}`}`];
  if (r.source) lines.push(`${indent}contract: ${r.source.type} ${r.source.path || `${r.source.profile || ''} ${r.source.document || r.source.kind || ''}`}`.trimEnd());
  lines.push(`${indent}| Check | Result | Detail |`, `${indent}|---|---|---|`);
  for (const c of r.checks) lines.push(`${indent}| ${c.name} | ${c.result} | ${c.detail} |`);
  for (const f of r.findings) lines.push(`${indent}${f.severity === 'error' ? 'FAIL' : 'WARN'} ${f.code}${f.line ? ` line ${f.line}` : ''}: ${f.message}`);
  return lines.join('\n');
}

export function main(argv = process.argv.slice(2), io = { out: (s) => process.stdout.write(`${s}\n`), err: (s) => process.stderr.write(`${s}\n`) }) {
  let args;
  try {
    args = parseArgs(argv);
    if (args.cmd === 'help') { io.out(USAGE); return 0; }
    const ctx = loadContext(args.brainRoot || DEFAULT_BRAIN_ROOT);
    if (args.cmd === 'kinds') {
      for (const a of ctx.catalog.artifacts) {
        let mode = 'requiredSections';
        if (a.structureSource?.profile) mode = a.structureSource.directory ? 'profile-directory' : 'profile';
        else if (a.structureSource?.template) mode = 'template';
        else if (ctx.overlay.kindTemplates?.[a.id]) mode = 'writer-template';
        else if (!(a.requiredSections || []).length) mode = 'none';
        io.out(`${a.id}\t${mode}\t${a.ownerSkill}`);
      }
      return 0;
    }
    if (args.cmd === 'layout') {
      if (!args.root) throw new ContractError('layout needs --root <project>');
      const r = scaffoldLayout(ctx, args.root, args.params);
      io.out(`created folders: ${r.created.join(', ') || 'none'}`);
      io.out(`kept folders: ${r.kept.join(', ') || 'none'}`);
      io.out(`docs/README.md: ${r.readme}${r.readme === 'kept' ? ' (add or update the Document routing table in place)' : ''}`);
      if (r.legacy.length) io.out(`existing flat documents to map, not duplicate: ${r.legacy.join(', ')}`);
      return 0;
    }
    if (!args.kind) throw new ContractError('--kind is required');
    if (args.cmd === 'skeleton') {
      const artifact = findArtifact(ctx, args.kind);
      if (args.outDir) {
        const outputs = args.output ? [args.output] : artifact.outputs;
        mkdirSync(args.outDir, { recursive: true });
        for (const o of outputs) {
          const target = join(args.outDir, basename(substitute(o, args.params)));
          if (existsSync(target)) { io.out(`kept existing ${target}`); continue; }
          writeFileSync(target, renderSkeleton(ctx, resolveContract(ctx, args.kind, { output: o }), args.params));
          io.out(`wrote ${target}`);
        }
        return 0;
      }
      const contract = resolveContract(ctx, args.kind, { output: args.output, template: args.template });
      const text = renderSkeleton(ctx, contract, args.params);
      if (args.out) {
        if (existsSync(args.out)) { io.err(`refusing to overwrite ${args.out}; update the existing document in place`); return 2; }
        mkdirSync(dirname(args.out), { recursive: true });
        writeFileSync(args.out, text);
        io.out(`wrote ${args.out}`);
      } else io.out(text);
      return 0;
    }
    if (args.cmd !== 'check') throw new ContractError(`unknown command ${args.cmd}`);
    const opts = { root: args.root, params: args.params, ready: args.ready, links: args.links, template: args.template, output: args.output };
    let result;
    if (args.dir) result = checkDirectory(ctx, args.kind, args.dir, opts);
    else if (args.file) {
      if (!existsSync(args.file)) throw new ContractError(`file not found: ${args.file}`);
      result = checkFile(ctx, args.kind, args.file, opts);
    } else throw new ContractError('--file or --dir is required');
    if (args.json) io.out(JSON.stringify({ tool: 'check-structure', version: VERSION, ...result }, null, 2));
    else if (result.files) {
      io.out(`check-structure ${VERSION} kind=${result.kind} overall=${result.overall}`);
      io.out(printResult({ dir: result.dir, checks: result.directory.checks, findings: result.directory.findings }));
      for (const f of result.files) io.out(`\n${printResult(f)}`);
    } else {
      io.out(`check-structure ${VERSION} kind=${result.kind} overall=${result.overall}`);
      io.out(printResult(result));
    }
    return result.overall === 'FAIL' ? 1 : 0;
  } catch (e) {
    if (e instanceof ContractError || e instanceof SyntaxError || e.code === 'ENOENT') { io.err(`check-structure: ${e.message}`); io.err(USAGE); return 2; }
    throw e;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}

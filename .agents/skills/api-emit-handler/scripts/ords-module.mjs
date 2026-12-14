#!/usr/bin/env node
// ords-module.mjs - emit and check one complete ORDS module deployment file.
//
// Rules: rules/stack/oracle-ords.md ORDS-01..ORDS-07. One file per actual ORDS
// module (database/ords/<module-name>.sql). All module, template, handler,
// parameter, and module-privilege calls sit inside ONE outer anonymous block.
// Handler p_source strings keep their own runtime blocks. DDL, migrations,
// shared security bootstrap, and seeds belong in other files.
//
// Commands:
//   emit  --spec <manifest.json> --out <database/ords/<module>.sql> [--fault-after <n>]
//   check --file <database/ords/<module>.sql> [--manifest <manifest.json>]
//         [--openapi <openapi.yaml|json>] [--openapi-prefix </base>] [--template] [--json]
//
// Exit codes: 0 PASS, 1 FAIL, 2 NOT RUN (input missing or unreadable).
// No dependencies beyond Node >= 20 built-ins. Static checks only: a PASS here
// does not prove that the file compiles or deploys. See api-audit for live checks.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RESERVED_BINDS = [
  'q', 'limit', 'page', 'offset', 'page_size', 'page_offset',
  'fetch_offset', 'fetch_size', 'row_offset', 'row_count',
];

const SOURCE_TYPES = {
  plsql: 'ords.source_type_plsql',
  collection_feed: 'ords.source_type_collection_feed',
  collection_item: 'ords.source_type_collection_item',
  query: 'ords.source_type_query',
  query_one_row: 'ords.source_type_query_one_row',
  media: 'ords.source_type_media',
};
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const PARAM_SOURCES = ['HEADER', 'RESPONSE', 'URI'];
const PARAM_ACCESS = ['IN', 'OUT', 'INOUT'];
const PARAM_TYPES = ['STRING', 'INT', 'DOUBLE', 'BOOLEAN', 'LONG', 'TIMESTAMP'];
const MAX_LITERAL_BYTES = 32767;
const FAULT_CODE = -20990;

export class SpecError extends Error {}

// ---------------------------------------------------------------------------
// Emit
// ---------------------------------------------------------------------------

function sqlLiteral(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function normalizePattern(p) {
  return String(p).trim().replace(/^\/+/, '');
}

function validateSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== 'object') throw new SpecError('Spec is not a JSON object.');
  const moduleName = spec.module_name;
  if (!moduleName || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(moduleName)) {
    errors.push('module_name is required and may contain only letters, digits, ".", "_", and "-".');
  }
  const ords = spec.ords || {};
  if (!ords.base_path || !/^[A-Za-z0-9._\-/]+\/$/.test(ords.base_path) || ords.base_path.startsWith('/')) {
    errors.push('ords.base_path is required, relative, and must end with "/" (for example "orders/").');
  }
  for (const key of ['owner', 'ords_version']) {
    if (!ords[key] || String(ords[key]).trim() === '') {
      errors.push(`ords.${key} is required. Use a GAP marker when the value is unknown.`);
    }
  }
  if (ords.metadata_commit && !['end-of-block', 'none'].includes(ords.metadata_commit)) {
    errors.push('ords.metadata_commit must be "end-of-block" or "none".');
  }
  if (!Array.isArray(spec.endpoints) || spec.endpoints.length === 0) {
    errors.push('endpoints must be a non-empty array. A module file never carries a partial endpoint set.');
  }
  const seen = new Set();
  for (const [i, e] of (spec.endpoints || []).entries()) {
    const label = `endpoints[${i}] ${e && e.method} ${e && e.path}`;
    if (!e || typeof e.path !== 'string' || e.path.trim() === '') { errors.push(`${label}: path is required.`); continue; }
    if (/\{[^}]*\}/.test(e.path)) errors.push(`${label}: use ORDS ":name" form, not "{name}".`);
    const method = String(e.method || '').toUpperCase();
    if (!METHODS.includes(method)) errors.push(`${label}: method must be one of ${METHODS.join(', ')}.`);
    const key = `${method} ${normalizePattern(e.path)}`;
    if (seen.has(key)) errors.push(`${label}: duplicate path and method.`);
    seen.add(key);
    const h = e.ords || {};
    const st = h.source_type || 'plsql';
    if (!SOURCE_TYPES[st]) errors.push(`${label}: ords.source_type "${st}" is not supported.`);
    if (typeof h.source !== 'string' || h.source.trim() === '') {
      errors.push(`${label}: ords.source is required. Every endpoint in the module needs its handler.`);
    } else {
      if (Buffer.byteLength(sqlLiteral(h.source), 'utf8') > MAX_LITERAL_BYTES) {
        errors.push(`${label}: ords.source exceeds ${MAX_LITERAL_BYTES} bytes as a literal. Move logic into a package.`);
      }
      if (h.source.split(/\r?\n/).some((l) => /^\s*[/.#]\s*$/.test(l) || /^\s*#/.test(l))) {
        errors.push(`${label}: ords.source has a line that SQL*Plus/SQLcl reads as a client command ("/", ".", or "#").`);
      }
      if (st === 'plsql') {
        const bad = reservedBindsIn(h.source);
        if (bad.length) errors.push(`${label}: binds reserved ORDS names ${bad.map((b) => ':' + b).join(', ')}.`);
      }
    }
    for (const [j, p] of (h.parameters || []).entries()) {
      const pl = `${label} parameters[${j}]`;
      if (!p.name || !p.bind) errors.push(`${pl}: name and bind are required.`);
      if (p.bind && RESERVED_BINDS.includes(String(p.bind).toLowerCase())) errors.push(`${pl}: bind "${p.bind}" is a reserved ORDS name.`);
      if (!PARAM_SOURCES.includes(p.source || 'HEADER')) errors.push(`${pl}: source must be ${PARAM_SOURCES.join('|')}.`);
      if (!PARAM_ACCESS.includes(p.access || 'IN')) errors.push(`${pl}: access must be ${PARAM_ACCESS.join('|')}.`);
      if (!PARAM_TYPES.includes(p.type || 'STRING')) errors.push(`${pl}: type must be ${PARAM_TYPES.join('|')}.`);
    }
  }
  if (errors.length) throw new SpecError(errors.join('\n'));
}

export function reservedBindsIn(source) {
  const found = new Set();
  const re = /:([A-Za-z_][A-Za-z0-9_]*)/g;
  let m;
  const text = String(source).replace(/'(?:[^']|'')*'/g, "''"); // ignore binds inside nested literals
  while ((m = re.exec(text)) !== null) {
    const prev = text[m.index - 1];
    if (prev === ':' || text[m.index + 1] === '=') continue; // ":=" assignment
    const name = m[1].toLowerCase();
    if (RESERVED_BINDS.includes(name)) found.add(name);
  }
  return [...found].sort();
}

function inventoryOf(spec) {
  return spec.endpoints.map((e) => ({
    pattern: normalizePattern(e.path),
    method: String(e.method).toUpperCase(),
    capability: e.folder || 'General',
    ords: {
      source_type: (e.ords && e.ords.source_type) || 'plsql',
      source: e.ords.source,
      items_per_page: e.ords.items_per_page ?? null,
      mimes_allowed: e.ords.mimes_allowed ?? null,
      comments: e.ords.comments ?? null,
      template_comments: e.ords.template_comments ?? null,
      parameters: (e.ords.parameters || []).map((p) => ({
        name: p.name, bind: p.bind, source: p.source || 'HEADER',
        access: p.access || 'IN', type: p.type || 'STRING', comments: p.comments ?? null,
      })),
    },
  }));
}

export function inventoryHash(spec) {
  const canonical = JSON.stringify({
    module: spec.module_name,
    base_path: spec.ords.base_path,
    items_per_page: spec.ords.items_per_page ?? 0,
    status: spec.ords.status || 'PUBLISHED',
    module_privilege: spec.ords.module_privilege || null,
    endpoints: inventoryOf(spec),
  });
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function emitModule(spec, options = {}) {
  validateSpec(spec);
  const ords = spec.ords;
  const inv = inventoryOf(spec);
  const faultAfter = options.faultAfter ?? null;
  if (faultAfter !== null && (!Number.isInteger(faultAfter) || faultAfter < 1 || faultAfter > inv.length)) {
    throw new SpecError(`--fault-after must be an integer from 1 to ${inv.length}.`);
  }
  const commitPolicy = ords.metadata_commit || 'end-of-block';
  const templates = new Set(inv.map((e) => e.pattern));
  const out = [];
  const bar = '-- ' + '='.repeat(76);
  out.push(bar);
  out.push(`-- ORDS module: ${spec.module_name}`);
  out.push(`-- File: database/ords/${spec.module_name}.sql (the only deployment file for this module)`);
  out.push(`-- Base path: ${ords.base_path}`);
  out.push(`-- ORDS version prerequisite: ${ords.ords_version}`);
  out.push(`-- Owner: ${ords.owner}`);
  out.push(`-- Metadata commit policy: ${commitPolicy} (verify against the installed ORDS version)`);
  out.push(`-- Generated by: plugins/api-architect/skills/api-emit-handler/scripts/ords-module.mjs`);
  out.push(`-- Inventory sha256: ${inventoryHash(spec)}`);
  out.push(`-- Endpoint inventory (${inv.length} handlers, ${templates.size} templates):`);
  for (const e of inv) out.push(`--   ${e.method.padEnd(6)} ${e.pattern}`);
  out.push('-- Not in this file: DDL, migrations, shared security bootstrap (roles,');
  out.push('-- privileges, ORDS.ENABLE_SCHEMA), packages, and seed or grant changes.');
  out.push('-- One outer block is a packaging rule. It does not prove atomic deployment.');
  if (faultAfter !== null) {
    out.push(`-- TEST ONLY: fault injection after handler ${faultAfter}. Never deploy outside a disposable test schema.`);
  }
  out.push(bar);
  out.push('whenever sqlerror exit failure rollback');
  out.push('set define off');
  out.push('');
  out.push('begin');
  out.push('  ords.define_module(');
  out.push(`    p_module_name    => ${sqlLiteral(spec.module_name)},`);
  out.push(`    p_base_path      => ${sqlLiteral(ords.base_path)},`);
  out.push(`    p_items_per_page => ${Number(ords.items_per_page ?? 0)},`);
  out.push(`    p_status         => ${sqlLiteral(ords.status || 'PUBLISHED')},`);
  out.push(`    p_comments       => ${sqlLiteral(ords.comments || spec.module_name)});`);

  // Group by capability in first-appearance order; keep manifest order inside a group.
  const groups = [];
  const byName = new Map();
  for (const e of inv) {
    if (!byName.has(e.capability)) { byName.set(e.capability, []); groups.push(e.capability); }
    byName.get(e.capability).push(e);
  }
  const defined = new Set();
  let handlerCount = 0;
  for (const g of groups) {
    out.push('');
    out.push(`  -- Capability: ${g}`);
    for (const e of byName.get(g)) {
      if (!defined.has(e.pattern)) {
        defined.add(e.pattern);
        out.push('  ords.define_template(');
        out.push(`    p_module_name => ${sqlLiteral(spec.module_name)},`);
        out.push(`    p_pattern     => ${sqlLiteral(e.pattern)},`);
        out.push(`    p_comments    => ${sqlLiteral(e.ords.template_comments || e.pattern)});`);
      }
      out.push('  ords.define_handler(');
      out.push(`    p_module_name    => ${sqlLiteral(spec.module_name)},`);
      out.push(`    p_pattern        => ${sqlLiteral(e.pattern)},`);
      out.push(`    p_method         => ${sqlLiteral(e.method)},`);
      out.push(`    p_source_type    => ${SOURCE_TYPES[e.ords.source_type]},`);
      if (e.ords.items_per_page !== null) out.push(`    p_items_per_page => ${Number(e.ords.items_per_page)},`);
      if (e.ords.mimes_allowed !== null) out.push(`    p_mimes_allowed  => ${sqlLiteral(e.ords.mimes_allowed)},`);
      out.push(`    p_comments       => ${sqlLiteral(e.ords.comments || `${e.method} ${e.pattern}`)},`);
      out.push(`    p_source         => ${sqlLiteral(e.ords.source)});`);
      for (const p of e.ords.parameters) {
        out.push('  ords.define_parameter(');
        out.push(`    p_module_name        => ${sqlLiteral(spec.module_name)},`);
        out.push(`    p_pattern            => ${sqlLiteral(e.pattern)},`);
        out.push(`    p_method             => ${sqlLiteral(e.method)},`);
        out.push(`    p_name               => ${sqlLiteral(p.name)},`);
        out.push(`    p_bind_variable_name => ${sqlLiteral(p.bind)},`);
        out.push(`    p_source_type        => ${sqlLiteral(p.source)},`);
        out.push(`    p_param_type         => ${sqlLiteral(p.type)},`);
        out.push(`    p_access_method      => ${sqlLiteral(p.access)},`);
        out.push(`    p_comments           => ${sqlLiteral(p.comments || p.name)});`);
      }
      handlerCount += 1;
      if (faultAfter === handlerCount) {
        out.push(`  raise_application_error(${FAULT_CODE}, ${sqlLiteral(`api-emit-handler fault injection after handler ${faultAfter}`)});`);
      }
    }
  }
  if (ords.module_privilege) {
    out.push('');
    out.push('  -- Module-owned association only. The privilege itself lives in the shared security bootstrap.');
    out.push('  ords.set_module_privilege(');
    out.push(`    p_module_name    => ${sqlLiteral(spec.module_name)},`);
    out.push(`    p_privilege_name => ${sqlLiteral(ords.module_privilege)});`);
  }
  out.push('');
  if (commitPolicy === 'end-of-block') out.push('  commit;');
  out.push('exception');
  out.push('  when others then');
  out.push('    rollback;');
  out.push('    raise;');
  out.push('end;');
  out.push('/');
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Check
// ---------------------------------------------------------------------------

// Replace comments with spaces and string literals with placeholders.
// Returns { code, literals } where code keeps line structure.
export function maskSql(text) {
  const literals = [];
  let code = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '-' && next === '-') {
      const end = text.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      code += ' '.repeat(stop - i);
      i = stop;
    } else if (c === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      code += text.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else if ((c === 'q' || c === 'Q') && next === "'" && i + 2 < n) {
      const open = text[i + 2];
      const close = { '[': ']', '{': '}', '(': ')', '<': '>' }[open] || open;
      const end = text.indexOf(close + "'", i + 3);
      const stop = end === -1 ? n : end + 2;
      const value = text.slice(i + 3, end === -1 ? n : end);
      literals.push(value);
      code += `\u0001${literals.length - 1}\u0002` + value.replace(/[^\n]/g, '');
      i = stop;
    } else if (c === "'") {
      let j = i + 1;
      let value = '';
      while (j < n) {
        if (text[j] === "'" && text[j + 1] === "'") { value += "'"; j += 2; continue; }
        if (text[j] === "'") break;
        value += text[j];
        j += 1;
      }
      literals.push(value);
      const newlines = (value.match(/\n/g) || []).length;
      code += `\u0001${literals.length - 1}\u0002` + '\n'.repeat(newlines);
      i = j + 1;
    } else {
      code += c;
      i += 1;
    }
  }
  return { code, literals };
}

const DIRECTIVE = /^\s*(whenever|set|prompt|spool|rem|remark|define|undefine|show|alter\s+session\s+set\s+current_schema)\b/i;

function literalValue(expr, literals) {
  const parts = expr.split('||').map((s) => s.trim());
  let out = '';
  for (const part of parts) {
    const m = /^\u0001(\d+)\u0002$/.exec(part);
    if (!m) return null;
    out += literals[Number(m[1])];
  }
  return out;
}

function splitArgs(argText) {
  const args = [];
  let depth = 0;
  let cur = '';
  for (const ch of argText) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { args.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) args.push(cur);
  const named = {};
  for (const a of args) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=>\s*([\s\S]*)$/.exec(a);
    if (m) named[m[1].toLowerCase()] = m[2].trim();
  }
  return named;
}

function findCalls(code, name) {
  const calls = [];
  const re = new RegExp(`\\bords\\s*\\.\\s*${name}\\s*\\(`, 'gi');
  let m;
  while ((m = re.exec(code)) !== null) {
    let depth = 1;
    let j = re.lastIndex;
    while (j < code.length && depth > 0) {
      if (code[j] === '(') depth += 1;
      else if (code[j] === ')') depth -= 1;
      j += 1;
    }
    calls.push({ index: m.index, args: splitArgs(code.slice(re.lastIndex, j - 1)) });
  }
  return calls;
}

function lineOf(code, index) {
  return code.slice(0, index).split('\n').length;
}

function parseHeaderInventory(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^--\s*Endpoint inventory/i.test(l));
  if (start === -1) return null;
  const items = [];
  for (let k = start + 1; k < lines.length; k += 1) {
    const m = /^--\s+(GET|POST|PUT|PATCH|DELETE)\s+(\S+)\s*$/.exec(lines[k]);
    if (!m) break;
    items.push(`${m[1]} ${normalizePattern(m[2])}`);
  }
  return items;
}

export function checkModuleText(text, opts = {}) {
  const findings = [];
  const add = (code, detail, line = null) => findings.push({ code, detail, line });
  const { code, literals } = maskSql(text);
  const lines = code.split('\n');

  // Structure: exactly one top-level block terminated by "/".
  const slashLines = [];
  lines.forEach((l, idx) => { if (/^\s*\/\s*$/.test(l)) slashLines.push(idx); });
  if (slashLines.length !== 1) {
    add('BLOCK_COUNT', `Expected exactly 1 top-level block terminated by "/", found ${slashLines.length}.`);
  }
  const lastSlash = slashLines.length ? slashLines[slashLines.length - 1] : lines.length;
  const before = lines.slice(0, slashLines.length ? slashLines[0] : lines.length)
    .filter((l) => l.trim() !== '' && !DIRECTIVE.test(l));
  const firstCode = before.length ? before[0].trim() : '';
  if (!/^(declare|begin)\b/i.test(firstCode)) {
    add('NOT_ANONYMOUS_BLOCK', 'The deployment code must be one anonymous DECLARE/BEGIN ... END; block.');
  }
  const after = lines.slice(lastSlash + 1).filter((l) => l.trim() !== '' && !DIRECTIVE.test(l));
  if (after.length) add('STATEMENT_OUTSIDE_BLOCK', `Code after the outer block: "${after[0].trim().slice(0, 60)}".`);

  // Calls.
  const modules = findCalls(code, 'define_module');
  const templatesCalls = findCalls(code, 'define_template');
  const handlers = findCalls(code, 'define_handler');
  const params = findCalls(code, 'define_parameter');
  if (modules.length !== 1) add('MODULE_DEFINITION_COUNT', `Expected 1 ords.define_module call, found ${modules.length}.`);
  const moduleName = modules.length ? literalValue(modules[0].args.p_module_name || '', literals) : null;
  if (modules.length && moduleName === null) add('NON_LITERAL_ARG', 'define_module p_module_name is not a literal.', lineOf(code, modules[0].index));
  if (moduleName !== null && opts.expectedModule && !opts.template && moduleName !== opts.expectedModule) {
    add('MODULE_NAME_MISMATCH', `define_module names "${moduleName}" but the file is "${opts.expectedModule}.sql".`);
  }
  const moduleIndex = modules.length ? modules[0].index : Infinity;

  const definedTemplates = new Map();
  for (const t of templatesCalls) {
    const ln = lineOf(code, t.index);
    const mod = literalValue(t.args.p_module_name || '', literals);
    const pat = literalValue(t.args.p_pattern || '', literals);
    if (mod === null || pat === null) { add('NON_LITERAL_ARG', 'define_template module/pattern is not a literal.', ln); continue; }
    if (moduleName !== null && mod !== moduleName) add('FOREIGN_MODULE', `define_template targets module "${mod}".`, ln);
    if (t.index < moduleIndex) add('MODULE_NOT_FIRST', `Template "${pat}" is defined before define_module.`, ln);
    const key = normalizePattern(pat);
    if (definedTemplates.has(key)) {
      add('TEMPLATE_REDEFINED', `Template "${pat}" is defined twice. DEFINE_TEMPLATE replaces existing handlers.`, ln);
    }
    definedTemplates.set(key, t.index);
  }

  const inventory = [];
  const handlerKeys = new Set();
  for (const h of handlers) {
    const ln = lineOf(code, h.index);
    const mod = literalValue(h.args.p_module_name || '', literals);
    const pat = literalValue(h.args.p_pattern || '', literals);
    const method = literalValue(h.args.p_method || '', literals);
    if (mod === null || pat === null || method === null) { add('NON_LITERAL_ARG', 'define_handler module/pattern/method is not a literal.', ln); continue; }
    if (moduleName !== null && mod !== moduleName) add('FOREIGN_MODULE', `define_handler targets module "${mod}".`, ln);
    const key = normalizePattern(pat);
    const tIndex = definedTemplates.get(key);
    if (tIndex === undefined || tIndex > h.index) {
      add('HANDLER_WITHOUT_TEMPLATE', `Handler ${method} "${pat}" has no earlier define_template in this file.`, ln);
    }
    const hk = `${method.toUpperCase()} ${key}`;
    if (handlerKeys.has(hk)) add('HANDLER_DUPLICATE', `Handler ${hk} is defined twice.`, ln);
    handlerKeys.add(hk);
    inventory.push(hk);
    const sourceType = (h.args.p_source_type || '').toLowerCase().replace(/\s+/g, '');
    const source = literalValue(h.args.p_source || '', literals);
    if (source === null || source.trim() === '') {
      add('EMPTY_SOURCE', `Handler ${hk} has no literal p_source.`, ln);
    } else if (sourceType === '' || sourceType.endsWith('source_type_plsql')) {
      const bad = reservedBindsIn(source);
      if (bad.length && !opts.template) add('RESERVED_BIND', `Handler ${hk} binds ${bad.map((b) => ':' + b).join(', ')}.`, ln);
      if (bad.length && opts.template) add('RESERVED_BIND', `Template handler ${hk} binds ${bad.map((b) => ':' + b).join(', ')}.`, ln);
    }
  }
  for (const p of params) {
    const ln = lineOf(code, p.index);
    const pat = literalValue(p.args.p_pattern || '', literals);
    const method = literalValue(p.args.p_method || '', literals);
    if (pat === null || method === null) { add('NON_LITERAL_ARG', 'define_parameter pattern/method is not a literal.', ln); continue; }
    if (!handlerKeys.has(`${method.toUpperCase()} ${normalizePattern(pat)}`)) {
      add('PARAMETER_WITHOUT_HANDLER', `Parameter for ${method} "${pat}" precedes or lacks its handler.`, ln);
    }
  }

  // Separate concerns (outside handler source literals).
  const forbidden = [
    [/\bords\s*\.\s*(enable_schema|delete_module|define_privilege|create_privilege|delete_privilege|create_role|delete_role|define_service)\b/i, 'shared security bootstrap or teardown'],
    [/\bexecute\s+immediate\b/i, 'dynamic DDL'],
    [/\b(create|alter|drop|truncate|rename)\s+(or\s+replace\s+)?(table|index|sequence|view|package|procedure|function|trigger|type|synonym|user|role|directory)\b/i, 'DDL'],
    [/\b(grant|revoke)\b/i, 'grant change'],
    [/\b(insert\s+into|merge\s+into|update\s+\w+(\.\w+)?\s+set|delete\s+from)\b/i, 'data change or seed'],
  ];
  lines.forEach((l, idx) => {
    for (const [re, what] of forbidden) {
      if (re.test(l)) add('SEPARATE_CONCERN', `${what} belongs in its own file, not the module file: "${l.trim().slice(0, 60)}".`, idx + 1);
    }
  });
  if (/\bwhen\s+others\s+then\s+null\s*;/i.test(code)) add('SWALLOWED_EXCEPTION', 'WHEN OTHERS THEN NULL hides deployment failures (ORDS-05).');
  const commits = code.match(/\bcommit\b/gi) || [];
  if (commits.length > 1) add('COMMIT_COUNT', `Found ${commits.length} COMMIT statements; ORDS-06 allows one, at the outer block's end.`);
  if (commits.length === 1 && !/\bcommit\s*;\s*(exception\b|end\s*;)/i.test(code)) {
    add('COMMIT_POSITION', 'COMMIT is not the last statement of the outer block (ORDS-06).');
  }
  if (new RegExp(`raise_application_error\\s*\\(\\s*${FAULT_CODE}\\b`).test(code) && !opts.allowFault) {
    add('FAULT_INJECTION_PRESENT', 'This file contains test-only fault injection. Never deploy it.');
  }

  // Header inventory (ORDS-01 lists the complete endpoint inventory in the file).
  const header = parseHeaderInventory(text);
  if (header === null) {
    add('HEADER_MISSING', 'No "-- Endpoint inventory" header block lists the complete endpoint set.');
  } else if (!opts.template) {
    const a = [...header].sort().join('\n');
    const b = [...inventory].sort().join('\n');
    if (a !== b) add('HEADER_INVENTORY_MISMATCH', 'The header endpoint inventory differs from the define_handler calls.');
  }

  return { moduleName, inventory: inventory.sort(), templates: [...definedTemplates.keys()].sort(), findings };
}

export function manifestInventory(manifest) {
  return (manifest.endpoints || []).map((e) => `${String(e.method).toUpperCase()} ${normalizePattern(e.path)}`).sort();
}

export function compareInventories(left, right, leftOnlyCode, rightOnlyCode) {
  const findings = [];
  const r = new Set(right);
  const l = new Set(left);
  for (const k of left) if (!r.has(k)) findings.push({ code: leftOnlyCode, detail: k, line: null });
  for (const k of right) if (!l.has(k)) findings.push({ code: rightOnlyCode, detail: k, line: null });
  return findings;
}

// Shape-only path normalization: ":id" and "{id}" both become "{}".
function shape(key) {
  const [method, path] = key.split(' ');
  return `${method} ${path.replace(/:[A-Za-z_][A-Za-z0-9_]*/g, '{}').replace(/\{[^}]*\}/g, '{}')}`;
}

export function openApiOperations(text, prefix = '') {
  const strip = (p) => {
    let out = p.trim();
    const pre = prefix.replace(/\/+$/, '');
    if (pre && (out === pre || out.startsWith(pre + '/'))) out = out.slice(pre.length);
    return normalizePattern(out).replace(/\/+$/, '');
  };
  const httpMethods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) {
    const doc = JSON.parse(trimmed);
    if (!doc.paths || typeof doc.paths !== 'object') return { ops: null, reason: 'No "paths" object.' };
    const ops = [];
    for (const [p, item] of Object.entries(doc.paths)) {
      if (item && item.$ref) return { ops: null, reason: `Path item ${p} uses $ref; resolve it first.` };
      for (const m of Object.keys(item || {})) if (httpMethods.includes(m)) ops.push(`${m.toUpperCase()} ${strip(p)}`);
    }
    return { ops: ops.sort(), reason: null };
  }
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^paths:\s*(#.*)?$/.test(l));
  if (start === -1) {
    if (lines.some((l) => /^paths:\s*\{/.test(l))) return { ops: null, reason: 'Flow-style "paths" is not supported; use block YAML or JSON.' };
    return { ops: null, reason: 'No top-level "paths:" key.' };
  }
  const ops = [];
  let pathIndent = null;
  let methodIndent = null;
  let current = null;
  for (let k = start + 1; k < lines.length; k += 1) {
    const l = lines[k];
    if (/^\S/.test(l)) break; // next top-level key
    if (l.trim() === '' || /^\s*#/.test(l)) continue;
    const indent = l.length - l.trimStart().length;
    const pm = /^(\s+)(['"]?)(\/[^'"]*?)\2\s*:\s*(#.*)?$/.exec(l);
    if (pm && (pathIndent === null || indent === pathIndent)) {
      pathIndent = indent; current = pm[3]; methodIndent = null; continue;
    }
    if (current && indent > pathIndent) {
      if (methodIndent === null) methodIndent = indent;
      if (indent !== methodIndent) continue;
      const mm = /^\s+([A-Za-z$]+)\s*:/.exec(l);
      if (!mm) continue;
      if (mm[1] === '$ref') return { ops: null, reason: `Path item ${current} uses $ref; resolve it first.` };
      if (httpMethods.includes(mm[1].toLowerCase())) ops.push(`${mm[1].toUpperCase()} ${strip(current)}`);
    }
  }
  return { ops: ops.sort(), reason: null };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i += 1; }
    } else out._.push(a);
  }
  return out;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function report(results, asJson) {
  if (asJson) { process.stdout.write(JSON.stringify(results, null, 2) + '\n'); return; }
  for (const c of results.checks) {
    process.stdout.write(`CHECK ${c.name}: ${c.result}${c.note ? ` (${c.note})` : ''}\n`);
    for (const f of c.findings || []) {
      process.stdout.write(`  ${f.code}${f.line ? ` line ${f.line}` : ''}: ${f.detail}\n`);
    }
  }
  process.stdout.write(`RESULT: ${results.result}\n`);
}

export function runCheck(args) {
  const checks = [];
  if (!args.file || !existsSync(args.file)) {
    return { result: 'NOT RUN', checks: [{ name: 'structure', result: 'NOT RUN', note: `module file not found: ${args.file || '(none)'}` }] };
  }
  const text = readFileSync(args.file, 'utf8');
  const expectedModule = basename(args.file).replace(/\.sql$/i, '');
  const res = checkModuleText(text, { expectedModule, template: !!args.template, allowFault: !!args['allow-fault-injection'] });
  checks.push({ name: 'structure', result: res.findings.length ? 'FAIL' : 'PASS', findings: res.findings });

  if (args.manifest) {
    if (!existsSync(args.manifest)) checks.push({ name: 'manifest-parity', result: 'NOT RUN', note: `manifest not found: ${args.manifest}` });
    else {
      const manifest = readJson(args.manifest);
      const f = compareInventories(manifestInventory(manifest), res.inventory, 'MISSING_IN_MODULE', 'NOT_IN_MANIFEST');
      if (manifest.module_name !== res.moduleName) f.push({ code: 'MANIFEST_MODULE_MISMATCH', detail: `manifest "${manifest.module_name}" vs file "${res.moduleName}"`, line: null });
      checks.push({ name: 'manifest-parity', result: f.length ? 'FAIL' : 'PASS', findings: f });
    }
  } else checks.push({ name: 'manifest-parity', result: 'NOT RUN', note: 'no --manifest given' });

  if (args.openapi) {
    if (!existsSync(args.openapi)) checks.push({ name: 'contract-parity', result: 'NOT RUN', note: `contract not found: ${args.openapi}` });
    else {
      const { ops, reason } = openApiOperations(readFileSync(args.openapi, 'utf8'), typeof args['openapi-prefix'] === 'string' ? args['openapi-prefix'] : '');
      if (ops === null) checks.push({ name: 'contract-parity', result: 'NOT RUN', note: reason });
      else {
        const f = compareInventories(ops.map(shape), res.inventory.map(shape), 'MISSING_IN_MODULE', 'NOT_IN_CONTRACT');
        checks.push({ name: 'contract-parity', result: f.length ? 'FAIL' : 'PASS', findings: f });
      }
    }
  } else checks.push({ name: 'contract-parity', result: 'NOT RUN', note: 'no --openapi given' });

  const requested = checks.filter((c) => c.name === 'structure' || (c.name === 'manifest-parity' && args.manifest) || (c.name === 'contract-parity' && args.openapi));
  let result = 'PASS';
  if (requested.some((c) => c.result === 'NOT RUN')) result = 'NOT RUN';
  if (requested.some((c) => c.result === 'FAIL')) result = 'FAIL';
  return { result, module: res.moduleName, inventory: res.inventory, checks };
}

function main(argv) {
  const args = parseArgs(argv);
  const cmd = args._[0];
  if (cmd === 'emit') {
    if (!args.spec || !args.out) { process.stderr.write('emit needs --spec and --out\n'); return 2; }
    if (!existsSync(args.spec)) { process.stderr.write(`EMIT: NOT RUN - spec not found: ${args.spec}\n`); return 2; }
    let spec;
    try { spec = readJson(args.spec); } catch (e) { process.stderr.write(`EMIT: NOT RUN - spec is not JSON: ${e.message}\n`); return 2; }
    try {
      const faultAfter = args['fault-after'] === undefined ? null : Number(args['fault-after']);
      const sql = emitModule(spec, { faultAfter });
      const expected = `${spec.module_name}.sql`;
      if (basename(args.out) !== expected) {
        process.stderr.write(`EMIT: FAIL - output file must be named ${expected} (ORDS-01).\n`);
        return 1;
      }
      mkdirSync(dirname(args.out), { recursive: true });
      writeFileSync(args.out, sql, 'utf8');
      process.stdout.write(`EMIT: PASS - wrote ${args.out} (${spec.endpoints.length} handlers)\n`);
      return 0;
    } catch (e) {
      if (e instanceof SpecError) { process.stderr.write(`EMIT: FAIL\n${e.message}\n`); return 1; }
      throw e;
    }
  }
  if (cmd === 'check') {
    const results = runCheck(args);
    report(results, !!args.json);
    return results.result === 'PASS' ? 0 : results.result === 'FAIL' ? 1 : 2;
  }
  process.stderr.write('usage: ords-module.mjs emit --spec <json> --out <file> | check --file <sql> [--manifest <json>] [--openapi <file>]\n');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}

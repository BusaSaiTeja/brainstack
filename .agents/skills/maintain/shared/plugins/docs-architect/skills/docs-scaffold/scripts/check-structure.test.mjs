// node --test plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import {
  checkDirectory, checkDocument, checkFile, compileTemplate, githubSlug, loadContext, main,
  normalizeText, parseMarkdown, renderSkeleton, resolveContract, scaffoldLayout,
} from './check-structure.mjs';

const ctx = loadContext();
const codes = (r) => r.findings.filter((f) => f.severity === 'error').map((f) => f.code);
const tmp = () => mkdtempSync(join(tmpdir(), 'check-structure-'));
const skeleton = (kind, opts = {}, params = {}) => renderSkeleton(ctx, resolveContract(ctx, kind, opts), params);
const check = (kind, text, opts = {}) => checkDocument(text, resolveContract(ctx, kind, opts), opts);
const STRUCTURED_KINDS = ctx.catalog.artifacts
  .filter((a) => !['api-design', 'database-design'].includes(a.id))
  .filter((a) => a.structureSource || (a.requiredSections || []).length || ctx.overlay.kindTemplates?.[a.id]);

test('parser ignores headings inside fences and reads tables with escaped pipes', () => {
  const p = parseMarkdown('# A\n\n```text\n# not a heading\n```\n\n| X | Y |\n|---|---|\n| a \\| b | c |\n');
  assert.deepEqual(p.headings.map((h) => h.title), ['A']);
  assert.deepEqual(p.tables[0].rows[0], ['a | b', 'c']);
  assert.equal(p.unclosedFence, null);
  assert.equal(parseMarkdown('# A\n```\nopen').unclosedFence, 2);
});

test('templates match wildcards, bound parameters, and optional parts', () => {
  assert.ok(compileTemplate('{{PRODUCT_NAME}} — Product Requirements Document').regex.test(normalizeText('Leave Tracker - Product Requirements Document')));
  const bound = compileTemplate('{{PRODUCT_NAME}} — X', { PRODUCT_NAME: 'Leave Tracker' });
  assert.ok(bound.regex.test(normalizeText('Leave Tracker — X')));
  assert.ok(!bound.regex.test(normalizeText('Other — X')));
  const opt = compileTemplate('Implemented adaptations{{PAGES?}}');
  assert.ok(opt.regex.test('implemented adaptations') && opt.regex.test('implemented adaptations (lt-p01)'));
});

test('anchors follow GitHub slugs used by the captured reference', () => {
  assert.equal(githubSlug('1.3 Access and record scope'), '13-access-and-record-scope');
  assert.equal(githubSlug('Page 1: Sign In and Sign Out'), 'page-1-sign-in-and-sign-out');
});

test('overlay templates match their captured source titles and use declared parameters', () => {
  for (const [id, prof] of Object.entries(ctx.overlay.profiles)) {
    const profile = JSON.parse(readFileSync(join(ctx.brainRoot, prof.profileFile), 'utf8'));
    assert.equal(profile.profileId, id);
    const titles = new Set();
    for (const d of profile.documents) {
      d.headings.forEach((h) => titles.add(h.title));
      d.tables.forEach((t) => { t.section.forEach((s) => titles.add(s)); t.columns.forEach((c) => titles.add(c)); });
    }
    for (const [source, template] of Object.entries(prof.templates)) {
      assert.ok(titles.has(source), `overlay key not in profile: ${source}`);
      const c = compileTemplate(template);
      assert.ok(c.regex.test(normalizeText(source)), `template ${template} does not match ${source}`);
      for (const n of c.names) assert.ok(profile.productParameters.includes(n), `undeclared parameter ${n}`);
    }
    for (const docPath of Object.keys(prof.documents)) assert.ok(profile.documents.some((d) => d.sourcePath === docPath), docPath);
  }
});

test('every writer template and shared template agrees with catalog requiredSections', () => {
  const strip = (s) => normalizeText(s).replace(/^\d+(\.\d+)*\.?\s+/, '');
  for (const a of ctx.catalog.artifacts) {
    if (!(a.requiredSections || []).length) continue;
    let path = null;
    if (a.structureSource?.template) path = join(ctx.docsDir, a.structureSource.template);
    else if (ctx.overlay.kindTemplates?.[a.id]) path = join(ctx.brainRoot, Object.values(ctx.overlay.kindTemplates[a.id])[0]);
    if (!path) continue;
    const h2 = parseMarkdown(readFileSync(path, 'utf8')).headings.filter((h) => h.level === 2).map((h) => strip(h.title));
    assert.deepEqual(h2, a.requiredSections.map(strip), `${a.id}: ${basename(path)}`);
  }
  for (const map of Object.values(ctx.overlay.kindTemplates)) for (const p of Object.values(map)) assert.ok(existsSync(join(ctx.brainRoot, p)), p);
});

test('skeleton for every supported kind and output passes, and fails readiness on placeholders', () => {
  for (const a of STRUCTURED_KINDS) {
    const outputs = ctx.overlay.kindTemplates?.[a.id] ? Object.keys(ctx.overlay.kindTemplates[a.id]) : a.outputs;
    for (const output of outputs.filter((o) => o.endsWith('.md'))) {
      const opts = { output };
      const text = skeleton(a.id, opts, { PRODUCT_NAME: 'Leave Tracker', APP_CODE: 'LT' });
      const r = check(a.id, text, opts);
      assert.deepEqual(codes(r), [], `${a.id} ${output}: ${JSON.stringify(r.findings.slice(0, 3))}`);
      if (/\{\{/.test(text)) assert.ok(codes(check(a.id, text, { ...opts, ready: true })).includes('E_PLACEHOLDER'), `${a.id} ${output} ready`);
    }
  }
});

const PRD = () => skeleton('product-prd', {}, { PRODUCT_NAME: 'Leave Tracker' });

test('PRD negative fixtures: missing, out of order, wrong level, columns, table, control field', () => {
  const base = PRD();
  assert.deepEqual(codes(check('product-prd', base)), []);
  assert.ok(codes(check('product-prd', base.replace('## 7. Data ownership and dependencies', '## 7. Data owners'))).includes('E_HEADING_MISSING'));
  const swapped = base.replace('## 2. Outcomes and success measures', '## TMP').replace('## 4. Scope and priorities', '## 2. Outcomes and success measures').replace('## TMP', '## 4. Scope and priorities');
  assert.ok(codes(check('product-prd', swapped)).includes('E_HEADING_ORDER'));
  assert.ok(codes(check('product-prd', base.replace('## 4. Scope and priorities', '### 4. Scope and priorities'))).includes('E_HEADING_LEVEL'));
  assert.ok(codes(check('product-prd', base.replace('| ID | Priority | Requirement | Acceptance criteria |', '| ID | Requirement | Acceptance criteria | Priority |'))).includes('E_TABLE_COLUMNS'));
  assert.ok(codes(check('product-prd', base.replace(/\| Dependency \| Product boundary \|\n\|---\|---\|\n\| \{\{VALUE\}\} \| \{\{VALUE\}\} \|\n/, ''))).includes('E_TABLE_MISSING'));
  assert.ok(codes(check('product-prd', base.replace('| Audience | {{VALUE}} |\n', ''))).includes('E_CONTROL_FIELD'));
});

test('PRD IDs, parameters, extensions, and GAP format', () => {
  const base = PRD();
  const fr = base.replace('| {{ID}} | {{VALUE}} | {{VALUE}} | {{VALUE}} |', '| FR-01 | Must | A | B |\n| FR-01 | Must | C | D |\n| F-3 | Must | E | F |');
  const c = codes(check('product-prd', fr));
  assert.ok(c.includes('E_ID_DUPLICATE') && c.includes('E_ID_PATTERN'));
  assert.ok(codes(check('product-prd', base, { params: { PRODUCT_NAME: 'Other' } })).includes('E_HEADING_MISSING'));
  const ext = check('product-prd', base.replace('## 4. Scope and priorities', '## Extension: pilot notes\n\n## 4. Scope and priorities'));
  assert.deepEqual(codes(ext), []);
  assert.ok(ext.findings.some((f) => f.code === 'W_EXTENSION'));
  const gap = base.replace('# Leave Tracker — Product Requirements Document', '# Leave Tracker — Product Requirements Document\n\nGAP: pilot cohort');
  assert.ok(codes(check('product-prd', gap, { ready: true })).includes('E_GAP_FORMAT'));
  const goodGap = gap.replace('GAP: pilot cohort', 'GAP: pilot cohort - owner: product-owner - acceptance: cohort agreed');
  assert.ok(!codes(check('product-prd', goodGap, { ready: true })).includes('E_GAP_FORMAT'));
  assert.ok(codes(check('product-prd', `${base}\n\`\`\`text\nopen fence\n`)).includes('E_FENCE'));
});

test('MD.050 page blocks: minimum, stable IDs, numbering, nested content', () => {
  const base = skeleton('application-design', {}, { PRODUCT_NAME: 'Leave Tracker', APP_CODE: 'LT' });
  const page = (n, id) => `## Page ${n}: Screen ${n}\n\n\`${id}\` · List · FR-01\n\n### Notes\n\nText.\n`;
  const withPages = (blocks) => base.replace(/## Page 1: \{\{PAGE_NAME\}\}[\s\S]*?(?=# Other information)/, `${blocks}\n`);
  assert.deepEqual(codes(check('application-design', withPages(page(1, 'LT-P01') + page(2, 'LT-P02')))), []);
  assert.ok(codes(check('application-design', withPages(''))).includes('E_REPEAT_MIN'));
  assert.ok(codes(check('application-design', withPages(page(1, 'LT-P01') + page(2, 'LT-P03')))).includes('E_PAGE_ID'));
  assert.ok(codes(check('application-design', withPages(page(2, 'LT-P02') + page(1, 'LT-P01')))).includes('E_GROUP_NUMBER'));
  assert.ok(codes(check('application-design', withPages('## Page 1: Screen\n\nNo id line.\n'))).includes('E_PAGE_ID'));
});

test('template kinds: test plan section and per-case tables', () => {
  const plan = skeleton('test-plan');
  assert.ok(codes(check('test-plan', plan.replace('## 7. Concurrency and data integrity', '## 7. Concurrency'))).includes('E_HEADING_MISSING'));
  const cases = skeleton('test-plan', { output: 'test-cases.md' });
  const caseBlock = cases.slice(cases.indexOf('## Case'));
  const two = cases.replace(caseBlock, `${caseBlock.replace('{{CASE_ID}}: {{SCENARIO_NAME}}', 'TC-01: Login')}\n${caseBlock.replace('{{CASE_ID}}: {{SCENARIO_NAME}}', 'TC-02: Denied')}`);
  assert.deepEqual(codes(check('test-plan', two, { output: 'test-cases.md' })), []);
  const dropped = two.replace(/(## Case TC-02: Denied\n\n)\| Field \| Contract \|[\s\S]*?\n\n/, '$1');
  assert.ok(codes(check('test-plan', dropped, { output: 'test-cases.md' })).includes('E_TABLE_MISSING'));
});

test('links, anchors, and paths with project routing', () => {
  const root = tmp();
  try {
    mkdirSync(join(root, 'docs', '01-product'), { recursive: true });
    mkdirSync(join(root, 'docs', 'product'), { recursive: true });
    writeFileSync(join(root, 'docs', 'other.md'), '# Other\n\n## Real section\n');
    const body = `${PRD()}\n[ok](../other.md#real-section) [bad](../missing.md) [anchor](../other.md#nope)\n`;
    const prd = join(root, 'docs', '01-product', 'LT-PRD.md');
    writeFileSync(prd, body);
    const r = checkFile(ctx, 'product-prd', prd, { root });
    assert.deepEqual(codes(r).sort(), ['E_ANCHOR', 'E_LINK']);
    const moved = join(root, 'docs', 'product', 'requirements.md');
    writeFileSync(moved, PRD());
    assert.ok(codes(checkFile(ctx, 'product-prd', moved, { root })).includes('E_PATH'));
    writeFileSync(join(root, 'docs', 'README.md'), '# Docs\n\n| Artifact ID | Authoritative path |\n|---|---|\n| `product-prd` | `docs/product/requirements.md` |\n');
    assert.deepEqual(codes(checkFile(ctx, 'product-prd', moved, { root })), []);
    assert.equal(checkFile(ctx, 'product-prd', moved, {}).checks.find((c) => c.name === 'paths').result, 'NOT RUN');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('architecture directory: complete set, missing file, competing file', () => {
  const root = tmp();
  try {
    const dir = join(root, 'docs', '03-architecture');
    const out = [];
    assert.equal(main(['skeleton', '--kind', 'architecture', '--param', 'PRODUCT_NAME=LT', '--out-dir', dir], { out: (s) => out.push(s), err: () => {} }), 0);
    assert.equal(checkDirectory(ctx, 'architecture', dir, { root }).overall, 'PASS');
    rmSync(join(dir, '07-data-flow.md'));
    writeFileSync(join(dir, 'architecture.md'), '# Competing\n');
    const r = checkDirectory(ctx, 'architecture', dir, { root });
    assert.equal(r.overall, 'FAIL');
    assert.ok(r.directory.findings.some((f) => f.code === 'E_FILE_MISSING'));
    assert.ok(r.directory.findings.some((f) => f.code === 'W_COMPETING_FILE'));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('CLI exit codes and skeleton overwrite refusal', () => {
  const root = tmp();
  const io = { out: () => {}, err: () => {} };
  try {
    const f = join(root, 'LT-PRD.md');
    assert.equal(main(['skeleton', '--kind', 'product-prd', '--out', f], io), 0);
    assert.equal(main(['skeleton', '--kind', 'product-prd', '--out', f], io), 2);
    assert.equal(main(['check', '--kind', 'product-prd', '--file', f], io), 0);
    assert.equal(main(['check', '--kind', 'product-prd', '--file', f, '--ready'], io), 1);
    assert.equal(main(['check', '--kind', 'no-such-kind', '--file', f], io), 2);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('layout creates missing stage folders and routing, and never overwrites', () => {
  const root = tmp();
  try {
    const first = scaffoldLayout(ctx, root, { PRODUCT_NAME: 'Leave Tracker', APP_CODE: 'LT' });
    assert.equal(first.created.length, 15);
    assert.equal(first.created[0], '01-product');
    assert.equal(first.created[14], '15-user-guides');
    assert.equal(first.readme, 'created');
    const readme = readFileSync(join(root, 'docs', 'README.md'), 'utf8');
    assert.ok(readme.includes('`docs/01-product/LT-PRD.md`'));
    writeFileSync(join(root, 'docs', 'README.md'), '# Authored\n');
    writeFileSync(join(root, 'docs', 'PRD.md'), '# Existing\n');
    const second = scaffoldLayout(ctx, root, {});
    assert.equal(second.created.length, 0);
    assert.equal(second.readme, 'kept');
    assert.equal(readFileSync(join(root, 'docs', 'README.md'), 'utf8'), '# Authored\n');
    assert.deepEqual(second.legacy, ['docs/PRD.md']);
    const routed = readme.match(/`([a-z-]+)` \| `docs\//g).map((m) => m.slice(1, m.indexOf('`', 1)));
    for (const id of routed) assert.ok(ctx.catalog.artifacts.some((a) => a.id === id), `routing row ${id} is not a catalog artifact`);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

const tc = JSON.parse(readFileSync(join(ctx.docsDir, 'timecapture-structure.json'), 'utf8'));
const tcRoot = tc.sourceRoot;
test('captured TimeCapture reference documents pass their own contracts', { skip: !existsSync(tcRoot) && `reference source absent: ${tcRoot}` }, (t) => {
  for (const kind of ['product-prd', 'application-design']) {
    const doc = ctx.catalog.artifacts.find((a) => a.id === kind).structureSource.document;
    assert.equal(checkFile(ctx, kind, join(tcRoot, doc), { root: tcRoot }).overall, 'PASS', kind);
  }
  assert.equal(checkDirectory(ctx, 'architecture', join(tcRoot, 'docs', '03-architecture'), { root: tcRoot }).overall, 'PASS');
  const drift = tc.documents.filter((d) => createHash('sha256').update(readFileSync(join(tcRoot, d.sourcePath))).digest('hex') !== d.sha256);
  t.diagnostic(`source files whose sha256 differs from the captured profile: ${drift.length}`);
});

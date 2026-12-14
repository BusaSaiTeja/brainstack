// Run: node --test "plugins/api-architect/skills/api-document/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContract, checkDocument, parseMarkdown, DEFAULT_PROFILE } from '../scripts/check-design-structure.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const skeletonPath = join(here, '..', 'templates', 'md060-skeleton.md');
const profile = JSON.parse(readFileSync(DEFAULT_PROFILE, 'utf8'));
const md060 = loadContract(profile, 'md060');
const skeleton = readFileSync(skeletonPath, 'utf8');
const codes = (text, opts) => checkDocument(text, md060, opts).map((f) => f.code);

// Portal source documents are read-only references outside this repository.
const portal = 'D:/madhan-projects/nalsoft/products/nalsoft-portal/docs';
const portalMd060 = join(portal, '06-api-design', 'NPT-MD060-API-Design.md');
const portalMd070 = join(portal, '07-database-design', 'NPT-MD070-Database-Design.md');

test('contract derived from the profile has the expected fixed shape', () => {
  assert.equal(md060.fixed.length, 10);
  assert.equal(md060.tables.length, 6);
  assert.deepEqual(md060.fixed.filter((f) => f.level === 1).map((f) => f.title), [
    '1. Architectural Protocol & REST Conventions', '2. Endpoint Contracts',
    '3. Package Ownership & Transaction Boundaries', '4. Contract Coverage & Traceability',
    '5. Verification Limits & Open Integration Items',
  ]);
  const md070 = loadContract(profile, 'md070');
  assert.equal(md070.fixed.length, 13);
  assert.equal(md070.tables.length, 10);
});

test('MD.060 skeleton passes in template mode and fails final mode on placeholders', () => {
  assert.deepEqual(codes(skeleton), []);
  assert.ok(codes(skeleton, { final: true }).includes('UNFILLED_PLACEHOLDER'));
});

test('negative fixtures raise their findings', () => {
  const cases = [
    ['MISSING_SECTION', skeleton.replace(/^## 1\.2 Identity & Access Control Protocol$/m, '')],
    ['UNEXPECTED_SECTION', skeleton.replace('# 4. Contract Coverage & Traceability', '# 4. Coverage')],
    ['SECTION_ORDER', (() => {
      const a = skeleton.indexOf('## 1.3 Response & Error Structure');
      const b = skeleton.indexOf('## 1.4 Collection, Date & Version Rules');
      const c = skeleton.indexOf('# 2. Endpoint Contracts');
      return skeleton.slice(0, a) + skeleton.slice(b, c) + skeleton.slice(a, b) + skeleton.slice(c);
    })()],
    ['TITLE', skeleton.replace('— API Design (MD.060)', 'API Reference')],
    ['TABLE_LAYOUT', skeleton.replace('| Section | Owner | Source |', '| Section | Owner |')],
    ['TABLE_LAYOUT', skeleton.replace('| Item | Value |', '| Field | Value |')],
    ['INSTANCE_NUMBERING', skeleton.replace('### 2.1.1 `{{METHOD}}', '### Endpoint `{{METHOD}}')],
    ['NO_INSTANCES', skeleton.replace(/## 2\.1 Domain[\s\S]*?(?=# 3\.)/, '')],
    ['MALFORMED_GAP', skeleton + '\nGAP: base path undecided - owner: the-team - acceptance: decided\n'],
  ];
  for (const [code, text] of cases) assert.ok(codes(text).includes(code), `${code}: got ${codes(text).join(',')}`);
});

test('named extensions and fenced headings do not break the structure', () => {
  const withExtension = skeleton.replace('# 3. Package Ownership', '## Extension: Webhooks\n\nText.\n\n# 3. Package Ownership');
  assert.deepEqual(codes(withExtension), []);
  const fenced = skeleton.replace('# 4. Contract Coverage', '```text\n# not a heading\n```\n\n# 4. Contract Coverage');
  assert.deepEqual(codes(fenced), []);
  const { headings } = parseMarkdown('```\n# x\n```\n# Real\n');
  assert.deepEqual(headings.map((h) => h.title), ['Real']);
});

test('well-formed GAP markers pass', () => {
  const ok = skeleton + '\nGAP: rate limit per client - owner: security-owner - acceptance: limit recorded in MD.060 1.4\n';
  assert.deepEqual(codes(ok), []);
});

test('Portal source MD.060 passes its own profile', { skip: !existsSync(portalMd060) && 'Portal reference checkout not present' }, () => {
  assert.deepEqual(checkDocument(readFileSync(portalMd060, 'utf8'), md060), []);
});

test('Portal source MD.070 passes its own profile', { skip: !existsSync(portalMd070) && 'Portal reference checkout not present' }, () => {
  const md070 = loadContract(profile, 'md070');
  assert.deepEqual(checkDocument(readFileSync(portalMd070, 'utf8'), md070), []);
});

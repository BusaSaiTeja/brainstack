// Run: node --test plugins/api-architect/skills/api-emit-handler/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  emitModule, checkModuleText, maskSql, inventoryHash, openApiOperations,
  compareInventories, manifestInventory, reservedBindsIn, runCheck, SpecError,
} from '../scripts/ords-module.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'scripts', 'ords-module.mjs');
const specPath = join(here, 'fixtures', 'orders-api.manifest.json');
const openapiPath = join(here, 'fixtures', 'orders-api.openapi.yaml');
const templatePath = join(here, '..', 'templates', 'ords-module.sql');
const loadSpec = () => JSON.parse(readFileSync(specPath, 'utf8'));
const codes = (r) => r.findings.map((f) => f.code);
const check = (sql, extra = {}) => checkModuleText(sql, { expectedModule: 'orders-api', ...extra });

test('emitted module has one outer block and passes every structural check', () => {
  const sql = emitModule(loadSpec());
  const r = check(sql);
  assert.deepEqual(r.findings, []);
  assert.equal(r.moduleName, 'orders-api');
  assert.equal((sql.match(/^\/$/gm) || []).length, 1);
  assert.equal((sql.match(/^begin$/gm) || []).length, 1);
  assert.equal((sql.match(/ords\.define_module\(/g) || []).length, 1);
});

test('each template is defined once even when several methods share it', () => {
  const sql = emitModule(loadSpec());
  const { code, literals } = maskSql(sql);
  const patterns = [...code.matchAll(/define_template\(\s*p_module_name => \u0001\d+\u0002,\s*p_pattern\s*=> \u0001(\d+)\u0002/g)]
    .map((m) => literals[Number(m[1])]);
  assert.deepEqual(patterns, ['customers', 'customers/:id', 'orders/:id/approve']);
  assert.equal(check(sql).inventory.length, 5);
});

test('handlers keep their own runtime blocks and quotes survive a round trip', () => {
  const spec = loadSpec();
  const sql = emitModule(spec);
  const { literals } = maskSql(sql);
  for (const e of spec.endpoints) assert.ok(literals.includes(e.ords.source), `${e.method} ${e.path} source preserved`);
  assert.match(sql, /'Approved via ''''API'''''/);
});

test('emission is deterministic and the inventory hash tracks handler changes', () => {
  const a = emitModule(loadSpec());
  const b = emitModule(loadSpec());
  assert.equal(a, b);
  const spec = loadSpec();
  const before = inventoryHash(spec);
  spec.endpoints[0].ords.source = spec.endpoints[0].ords.source.replace('list_customers_p', 'list_customers_v2_p');
  assert.notEqual(inventoryHash(spec), before);
});

test('module commit sits once at the end of the outer block', () => {
  const sql = emitModule(loadSpec());
  assert.match(sql, /commit;\nexception\n {2}when others then\n {4}rollback;\n {4}raise;\nend;\n\/\n$/);
  const spec = loadSpec();
  spec.ords.metadata_commit = 'none';
  const noCommit = emitModule(spec);
  assert.doesNotMatch(noCommit.replace(/^--.*$/gm, ''), /\bcommit\b/);
  assert.deepEqual(check(noCommit).findings, []);
});

test('spec errors stop emission instead of producing a partial module', () => {
  const cases = [
    [(s) => { s.endpoints.push({ ...s.endpoints[0] }); }, /duplicate path and method/],
    [(s) => { delete s.endpoints[1].ords.source; }, /ords\.source is required/],
    [(s) => { s.endpoints[1].path = 'customers/{id}'; }, /use ORDS ":name" form/],
    [(s) => { s.endpoints[0].ords.source = 'begin x_p(p_q => :q); end;'; }, /reserved ORDS names :q/],
    [(s) => { s.endpoints[0].ords.source = 'begin x_p(p => :p_limit, o => :offset); end;'; }, /reserved ORDS names :offset/],
    [(s) => { s.endpoints[0].ords.source = 'begin\n/\nend;'; }, /client command/],
    [(s) => { s.endpoints[0].ords.source = 'begin null; end; --' + 'x'.repeat(33000); }, /exceeds 32767 bytes/],
    [(s) => { delete s.ords.owner; }, /ords\.owner is required/],
    [(s) => { s.ords.base_path = '/orders-api'; }, /base_path/],
    [(s) => { s.endpoints = []; }, /never carries a partial endpoint set/],
    [(s) => { s.endpoints[2].ords.parameters[0].bind = 'limit'; }, /reserved ORDS name/],
  ];
  for (const [mutate, message] of cases) {
    const spec = loadSpec();
    mutate(spec);
    assert.throws(() => emitModule(spec), (e) => e instanceof SpecError && message.test(e.message), String(message));
  }
});

test('legacy one-block-per-handler shape fails the block count', () => {
  const legacy = [
    '-- Endpoint inventory (1 handlers, 1 templates):',
    '--   GET    customers',
    'begin',
    "  ords.define_module(p_module_name => 'orders-api', p_base_path => 'orders-api/');",
    'end;',
    '/',
    'begin',
    "  ords.define_template(p_module_name => 'orders-api', p_pattern => 'customers');",
    "  ords.define_handler(p_module_name => 'orders-api', p_pattern => 'customers', p_method => 'GET',",
    "    p_source_type => ords.source_type_plsql, p_source => 'begin null; end;');",
    'end;',
    '/',
  ].join('\n');
  assert.ok(codes(check(legacy)).includes('BLOCK_COUNT'));
});

test('negative fixtures each raise their finding', () => {
  const good = emitModule(loadSpec());
  const firstHandler = good.indexOf('  ords.define_handler(');
  const cases = [
    ['TEMPLATE_REDEFINED', good.replace('  -- Capability: Orders', "  ords.define_template(p_module_name => 'orders-api', p_pattern => 'customers');\n  -- Capability: Orders")],
    ['HANDLER_WITHOUT_TEMPLATE', good.replace(/ords\.define_template\(\n\s+p_module_name => 'orders-api',\n\s+p_pattern\s+=> 'orders\/:id\/approve',\n\s+p_comments\s+=> '[^']*'\);\n/, '')],
    ['SEPARATE_CONCERN', good.replace('begin\n', 'begin\n  execute immediate \'create table t (x number)\';\n')],
    ['SEPARATE_CONCERN', good.replace('begin\n', "begin\n  ords.enable_schema(p_enabled => true);\n")],
    ['SEPARATE_CONCERN', good.replace('begin\n', "begin\n  ords.delete_module(p_module_name => 'orders-api');\n")],
    ['SWALLOWED_EXCEPTION', good.replace('    rollback;\n    raise;', '    null;')],
    ['COMMIT_COUNT', good.replace('  -- Capability: Orders', '  commit;\n  -- Capability: Orders')],
    ['FOREIGN_MODULE', good.replace("p_pattern     => 'orders/:id/approve'", "p_pattern     => 'orders/:id/approve'").replace(/p_module_name    => 'orders-api',\n(\s+p_pattern\s+=> 'orders\/:id\/approve')/, "p_module_name    => 'other-api',\n$1")],
    ['HEADER_INVENTORY_MISMATCH', good.replace('--   POST   orders/:id/approve\n', '')],
    ['HEADER_MISSING', good.replace(/-- Endpoint inventory.*\n/, '')],
    ['STATEMENT_OUTSIDE_BLOCK', good + "exec ords.publish_module(p_module_name => 'orders-api');\n"],
    ['MODULE_NOT_FIRST', (() => {
      const moduleCall = /  ords\.define_module\([\s\S]*?\);\n/.exec(good)[0];
      return good.replace(moduleCall, '').replace('  commit;', moduleCall + '  commit;');
    })()],
  ];
  assert.ok(firstHandler > 0);
  for (const [code, sql] of cases) {
    assert.ok(codes(check(sql)).includes(code), `${code} expected, got ${codes(check(sql)).join(',')}`);
  }
  assert.ok(codes(checkModuleText(good, { expectedModule: 'customers-api' })).includes('MODULE_NAME_MISMATCH'));
});

test('fault injection variant raises after the chosen handler and is flagged', () => {
  const sql = emitModule(loadSpec(), { faultAfter: 2 });
  const idx = sql.indexOf('raise_application_error(-20990');
  assert.ok(idx > 0);
  assert.equal((sql.slice(0, idx).match(/ords\.define_handler\(/g) || []).length, 2);
  assert.ok(codes(check(sql)).includes('FAULT_INJECTION_PRESENT'));
  assert.deepEqual(codes(check(sql, { allowFault: true })), []);
  assert.throws(() => emitModule(loadSpec(), { faultAfter: 9 }), SpecError);
});

test('manifest parity reports missing and undeclared handlers', () => {
  const spec = loadSpec();
  const fileInv = check(emitModule(spec)).inventory;
  assert.deepEqual(compareInventories(manifestInventory(spec), fileInv, 'MISSING_IN_MODULE', 'NOT_IN_MANIFEST'), []);
  const partial = { ...spec, endpoints: spec.endpoints.slice(0, 3) };
  const f = compareInventories(manifestInventory(spec), check(emitModule(partial)).inventory, 'MISSING_IN_MODULE', 'NOT_IN_MANIFEST');
  assert.deepEqual(f.map((x) => x.code).sort(), ['MISSING_IN_MODULE', 'MISSING_IN_MODULE']);
});

test('OpenAPI extraction handles block YAML, JSON, prefixes, and refuses unsupported shapes', () => {
  const yaml = readFileSync(openapiPath, 'utf8');
  const { ops } = openApiOperations(yaml);
  assert.deepEqual(ops, ['GET customers', 'GET customers/{customerId}', 'PATCH customers/{customerId}', 'POST customers', 'POST orders/{orderId}/approve']);
  const json = JSON.stringify({ paths: { '/v1/customers': { get: {}, parameters: [] } } });
  assert.deepEqual(openApiOperations(json, '/v1').ops, ['GET customers']);
  assert.equal(openApiOperations('paths: {"/x": {}}\n').ops, null);
  assert.equal(openApiOperations('paths:\n  /x:\n    $ref: "#/components/pathItems/x"\n').ops, null);
});

test('reserved bind scan ignores nested literals and non-reserved names', () => {
  assert.deepEqual(reservedBindsIn("begin p(:p_page, :p_limit, :search, ':q'); end;"), []);
  assert.deepEqual(reservedBindsIn('begin p(:page, :fetch_size); end;'), ['fetch_size', 'page']);
});

test('shipped module template passes structural checks in template mode', () => {
  const r = checkModuleText(readFileSync(templatePath, 'utf8'), { template: true });
  assert.deepEqual(r.findings, []);
});

test('CLI emits, checks with manifest and contract parity, and reports NOT RUN honestly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ords-module-'));
  try {
    const out = join(dir, 'database', 'ords', 'orders-api.sql');
    let r = spawnSync(process.execPath, [script, 'emit', '--spec', specPath, '--out', out], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    r = spawnSync(process.execPath, [script, 'check', '--file', out, '--manifest', specPath, '--openapi', openapiPath], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /CHECK contract-parity: PASS/);
    r = spawnSync(process.execPath, [script, 'check', '--file', out], { encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /CHECK manifest-parity: NOT RUN/);
    r = spawnSync(process.execPath, [script, 'emit', '--spec', specPath, '--out', join(dir, 'wrong-name.sql')], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    r = spawnSync(process.execPath, [script, 'check', '--file', join(dir, 'missing.sql')], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    const partialManifest = join(dir, 'partial.json');
    const spec = loadSpec();
    spec.endpoints.push({ path: 'customers/:id', method: 'DELETE', ords: { source: 'begin null; end;' } });
    writeFileSync(partialManifest, JSON.stringify(spec));
    const res = runCheck({ file: out, manifest: partialManifest });
    assert.equal(res.result, 'FAIL');
    assert.equal(res.checks.find((c) => c.name === 'manifest-parity').findings[0].code, 'MISSING_IN_MODULE');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

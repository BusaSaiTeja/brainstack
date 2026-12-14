import { existsSync, readFileSync, readdirSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const tooling = dirname(fileURLToPath(import.meta.url));
const specs = resolve(tooling, '../openapi');
const output = join(specs, 'generated');
const root = resolve(tooling, '../../..');
const inventoryPath = join(root, '.traceability', 'openapi-inventory.json');
const referencePath = join(root, 'dist', 'api-reference');
const mode = process.argv[2];
const requireContracts = process.argv[3] === '--require-contracts';
if (!['--generate', '--check', '--docs'].includes(mode) || process.argv.length > 4 ||
    (process.argv.length === 4 && !requireContracts)) {
  console.error('Usage: node contracts.mjs --generate|--check|--docs [--require-contracts]');
  process.exit(1);
}

// Never leave an old successful inventory after a failed or skipped check.
rmSync(inventoryPath, { force: true });
if (mode === '--docs') {
  // This command owns only this generated directory under the project build output.
  if (referencePath !== resolve(root, 'dist', 'api-reference')) throw new Error('Unsafe reference path');
  rmSync(referencePath, { recursive: true, force: true });
}

const contracts = (existsSync(specs) ? readdirSync(specs) : [])
  .filter((name) => name.endsWith('.openapi.yaml'))
  .sort();
if (contracts.length === 0) {
  if (requireContracts) {
    console.error('No *.openapi.yaml contracts found; at least one is required.');
    process.exit(1);
  }
  console.log('SKIPPED: no *.openapi.yaml contracts found.');
  process.exit(0);
}

const binaries = join(tooling, 'node_modules');
if (!existsSync(join(binaries, '@redocly/cli/bin/cli.js')) ||
    !existsSync(join(binaries, 'openapi-typescript/bin/cli.js')) ||
    !existsSync(join(binaries, 'yaml/package.json'))) {
  console.error('Contract tooling is missing. Run npm ci --prefix docs/06-api-design/tooling.');
  process.exit(1);
}
const run = (cli, args) => {
  const result = spawnSync(process.execPath, [join(binaries, cli), ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};

run('@redocly/cli/bin/cli.js', [
  'lint', '--extends', 'spec', ...contracts.map((name) => join(specs, name)),
]);

mkdirSync(output, { recursive: true });
const expected = new Set(contracts.map((name) => name.replace(/\.openapi\.yaml$/, '.d.ts')));
const unexpected = readdirSync(output).filter((name) => name.endsWith('.d.ts') && !expected.has(name));
if (unexpected.length) {
  console.error(`Remove obsolete generated declarations: ${unexpected.join(', ')}`);
  process.exit(1);
}
for (const name of contracts) {
  const target = name.replace(/\.openapi\.yaml$/, '.d.ts');
  run('openapi-typescript/bin/cli.js', [
    join(specs, name), '--output', join(output, target), '--default-non-nullable', 'false',
    ...(mode !== '--generate' ? ['--check'] : []),
  ]);
}

// Only publish evidence after every contract validates and all declarations match.
const { parse } = await import('yaml');
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const inventory = { schemaVersion: 1, contracts: [] };
for (const name of contracts) {
  const contractPath = join(specs, name);
  const bytes = readFileSync(contractPath);
  const document = parse(bytes.toString('utf8'));
  const operations = [];
  for (const [path, original] of Object.entries(document.paths ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    let item = original;
    const seen = new Set();
    while (item?.$ref) {
      const ref = item.$ref;
      if (typeof ref !== 'string' || !ref.startsWith('#/')) {
        throw new Error(`External path-item reference is unsupported in ${name}: ${ref}`);
      }
      if (seen.has(ref)) throw new Error(`Circular path-item reference in ${name}: ${ref}`);
      seen.add(ref);
      // OAS leaves conflicting fields in a referenced Path Item undefined.
      if (methods.some((method) => Object.hasOwn(item, method))) {
        throw new Error(`Path-item reference with local operations is ambiguous in ${name}: ${path}`);
      }
      item = ref.slice(2).split('/').reduce((value, token) => {
        const key = decodeURIComponent(token).replace(/~1/g, '/').replace(/~0/g, '~');
        return value?.[key];
      }, document);
      if (!item || typeof item !== 'object') throw new Error(`Unresolved path-item reference in ${name}: ${ref}`);
    }
    for (const method of methods) {
      if (!item || !Object.hasOwn(item, method)) continue;
      const operation = { method, path };
      if (item[method].operationId !== undefined) operation.operationId = item[method].operationId;
      operations.push(operation);
    }
  }
  inventory.contracts.push({
    path: relative(root, contractPath).split(sep).join('/'),
    sha256: createHash('sha256').update(bytes).digest('hex'),
    operations,
  });
}
mkdirSync(dirname(inventoryPath), { recursive: true });
writeFileSync(inventoryPath, `${JSON.stringify(inventory, null, 2)}\n`);
console.log(`OpenAPI operation inventory: ${relative(root, inventoryPath)}`);

if (mode === '--docs') {
  mkdirSync(referencePath, { recursive: true });
  const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const links = [];
  for (const name of contracts) {
    const page = `contract-${name.replace(/\.openapi\.yaml$/, '')}.html`;
    run('@redocly/cli/bin/cli.js', [
      'build-docs', join(specs, name), '--inlineBundle', '--output', join(referencePath, page),
      '--title', `API reference (partial coverage): ${name}`,
    ]);
    links.push(`<li><a href="${escapeHtml(encodeURIComponent(page))}">${escapeHtml(name)}</a></li>`);
  }
  writeFileSync(join(referencePath, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>API reference</title></head>
<body><main><h1>API reference</h1><p>These pages cover only the available contracts. They do not prove deployed API parity.</p><ul>${links.join('')}</ul></main></body></html>\n`);
  console.log(`API reference: ${relative(root, join(referencePath, 'index.html'))}`);
}

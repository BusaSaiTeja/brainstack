// Verify documentation targets and test ownership without freezing future feature names.
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
const errors = [];
const ignored = new Set(['.git', 'node_modules', 'dist', 'coverage', '.code-review-graph', 'graphify-out']);
async function exists(file) { try { await access(file); return true; } catch { return false; } }
async function visit(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(item.name) || item.isSymbolicLink()) continue;
    const file = path.join(directory, item.name);
    if (item.isDirectory()) await visit(file);
    else {
      if (/\.test\.tsx?$/.test(file) && !file.split(path.sep).includes('__tests__')) errors.push(`${file}: place tests in __tests__/`);
      if (file.endsWith('.md')) {
        const source = (await readFile(file, 'utf8')).replace(/```[\s\S]*?```/g, '');
        for (const match of source.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
          const href = match[1].replace(/^<|>$/g, '').split('#')[0];
          if (!href || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href)) continue;
          const target = path.resolve(path.dirname(file), decodeURIComponent(href));
          if (!await exists(target)) errors.push(`${file}: missing link ${href}`);
        }
      }
    }
  }
}
for (const required of ['src/app/router/router.tsx', 'src/shared/api/query-keys.ts',
  'docs/README.md', 'llmwiki/index.md', 'tsconfig.app.json', 'tsconfig.node.json']) {
  if (!await exists(required)) errors.push(`Missing baseline: ${required}`);
}
await visit('.');
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log('Documentation links and test ownership passed.');

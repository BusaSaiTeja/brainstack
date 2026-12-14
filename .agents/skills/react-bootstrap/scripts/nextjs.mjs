import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

// Next.js has its own App Router source and scripts. Never copy the Vite application unchanged.
export async function nextPlan(name, { hostingMode, withStorybook = false, withPwa = false }, templateRoot) {
  if (!['static-export', 'node-server'].includes(hostingMode)) throw new Error('Next.js requires --hosting-mode static-export|node-server.');
  if (withStorybook || withPwa) throw new Error('Next.js Storybook and PWA integrations require a separate verified combination.');
  const plan = new Map();
  const add = (rel, text) => plan.set(rel, text.replaceAll('{{PROJECT_NAME}}', name).replaceAll('{{HOSTING_MODE}}', hostingMode).replace(/\r\n/g, '\n'));
  const visit = async (dir, prefix = '') => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error('Template symlinks are unsupported.');
      if (entry.isDirectory()) await visit(path.join(dir, entry.name), rel);
      else add(rel, await readFile(path.join(dir, entry.name), 'utf8'));
    }
  };
  await visit(path.join(templateRoot, 'nextjs'));
  for (const rel of ['CLAUDE.md', 'CODEX.md', 'GEMINI.md', '.github/copilot-instructions.md', 'scripts/agent-rules.mjs']) add(rel, await readFile(path.join(templateRoot, 'project', rel), 'utf8'));
  const agents = await readFile(path.join(templateRoot, 'project/AGENTS.md'), 'utf8');
  const prefix = agents.slice(0, agents.indexOf('## Project Overview'));
  add('AGENTS.md', prefix.replace('web-react', 'web-nextjs') +
    '## Project-specific instructions\n\nThis project uses Next.js App Router in {{HOSTING_MODE}} mode.\n' +
    'Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` before review.\n' +
    'Keep browser code free of credentials. The server owns private access decisions.\n');
  const dependencies = JSON.parse(await readFile(path.join(templateRoot, 'package.deps.verified.json'), 'utf8'));
  const pick = (names) => Object.fromEntries(names.map((id) => [id, dependencies.devDependencies[id]]));
  add('package.json', JSON.stringify({ name, version: '0.1.0', private: true, type: 'module', engines: { node: '>=24 <25' },
    scripts: { dev: 'next dev', typecheck: 'tsc --noEmit', lint: 'eslint . --max-warnings=0', test: 'vitest run',
      build: hostingMode === 'node-server' ? 'next build && node scripts/standalone.mjs' : 'next build',
      start: hostingMode === 'node-server' ? 'node .next/standalone/server.js' : 'node scripts/serve-static.mjs out',
      'check:rules': 'node scripts/agent-rules.mjs --check', 'sync:rules': 'node scripts/agent-rules.mjs --sync',
      check: 'npm run check:rules && npm run typecheck && npm run lint && npm test && npm run build' },
    dependencies: { next: '16.4.6', react: dependencies.dependencies.react, 'react-dom': dependencies.dependencies['react-dom'] },
    devDependencies: { ...pick(['@types/react', '@types/react-dom', '@types/node', 'typescript', 'vitest', 'vite', '@vitejs/plugin-react', 'happy-dom', '@testing-library/react', '@testing-library/user-event']), eslint: '9.39.5', 'eslint-config-next': '16.4.6' },
  }, null, 2) + '\n');
  add('next.config.mjs', `const config = { output: '${hostingMode === 'node-server' ? 'standalone' : 'export'}', trailingSlash: true, images: { unoptimized: true } };\nexport default config;\n`);
  const ship = path.join(templateRoot, 'nextjs-modes', hostingMode);
  add('Dockerfile', await readFile(path.join(ship, 'Dockerfile'), 'utf8'));
  if (hostingMode === 'static-export') add('nginx.nextjs-static.conf', await readFile(path.join(ship, 'nginx.nextjs-static.conf'), 'utf8'));
  const manifest = '.bootstrap/files.json';
  add(manifest, JSON.stringify({ schemaVersion: 1, generator: 'react-bootstrap', framework: 'nextjs', hostingMode,
    status: 'authored', projectName: name, files: [...plan.keys(), manifest].sort() }, null, 2) + '\n');
  return plan;
}

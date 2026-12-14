#!/usr/bin/env node
// Deterministic, dependency-free generation. Installation and deployment are separate actions.
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nextPlan } from './nextjs.mjs';

const skillRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const templateRoot = path.join(skillRoot, 'templates');
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Template symlink is not supported: ${absolute}`);
    return entry.isDirectory() ? filesUnder(absolute) : [absolute];
  }));
  return files.flat().sort();
}

function withoutMetadata(value) {
  if (Array.isArray(value)) return value.map(withoutMetadata);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => key !== '//' && !key.startsWith('_comment'))
    .map(([key, item]) => [key, withoutMetadata(item)]));
}

export function renderTree(files, name = '<project>') {
  const root = new Map();
  for (const file of [...files].sort()) {
    let node = root;
    for (const part of file.split('/')) {
      if (!node.has(part)) node.set(part, new Map());
      node = node.get(part);
    }
  }
  const lines = [`${name}/`];
  function visit(node, indent) {
    const entries = [...node.entries()].sort(([a, ac], [b, bc]) =>
      Number(bc.size > 0) - Number(ac.size > 0) || a.localeCompare(b));
    entries.forEach(([label, children], index) => {
      const last = index === entries.length - 1;
      lines.push(`${indent}${last ? '\\-- ' : '|-- '}${label}${children.size ? '/' : ''}`);
      visit(children, indent + (last ? '    ' : '|   '));
    });
  }
  visit(root, '');
  return lines.join('\n');
}

export async function buildPlan(name, { withStorybook = false, framework = 'vite', hostingMode, withPwa = false } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '') || name.length > 100) {
    throw new Error('Use --name with a lowercase package name, for example customer-portal.');
  }
  if (framework === 'nextjs') return nextPlan(name, { hostingMode, withStorybook, withPwa }, templateRoot);
  if (framework !== 'vite' || hostingMode) throw new Error('Use --framework vite|nextjs; --hosting-mode applies only to Next.js.');
  const plan = new Map();
  function add(relative, content) {
    if (plan.has(relative)) throw new Error(`Duplicate template destination: ${relative}`);
    plan.set(relative, content.replaceAll('{{PROJECT_NAME}}', name).replace(/\r\n/g, '\n'));
  }
  async function copyTree(source, destination = '') {
    for (const absolute of await filesUnder(path.join(templateRoot, source))) {
      let relative = path.relative(path.join(templateRoot, source), absolute).split(path.sep).join('/');
      let content = await readFile(absolute, 'utf8');
      // Move maintained adjacent test templates into their owning __tests__ folder.
      if (/\.test\.tsx?$/.test(relative) && !relative.split('/').includes('__tests__')) {
        relative = path.posix.join(path.posix.dirname(relative), '__tests__', path.posix.basename(relative));
        content = content.replace(/(from\s+['"])\.\//g, '$1../');
      }
      add(path.posix.join(destination, relative), content);
    }
  }
  await copyTree('project');
  for (const folder of ['app', 'shared', 'styles']) await copyTree(folder, `src/${folder}`);
  for (const folder of ['auth', 'home', 'errors']) await copyTree(`features/${folder}`, `src/features/${folder}`);
  await copyTree('public', 'public');
  await copyTree('forms', 'examples/forms');
  if (withStorybook) await copyTree('profiles/storybook');
  for (const file of ['main.tsx']) add(`src/${file}`, await readFile(path.join(templateRoot, file), 'utf8'));
  for (const file of ['index.html', 'vite.config.ts', 'vitest.setup.ts', 'eslint.config.js',
    'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'Dockerfile']) {
    add(file, await readFile(path.join(templateRoot, file), 'utf8'));
  }
  const dependencies = withoutMetadata(JSON.parse(await readFile(path.join(templateRoot, 'package.deps.verified.json'), 'utf8')));
  const scripts = withoutMetadata(JSON.parse(await readFile(path.join(templateRoot, 'package.scripts.snippet.json'), 'utf8')));
  if (withPwa) {
    dependencies.devDependencies['vite-plugin-pwa'] = '2.0.0';
    dependencies.devDependencies['workbox-window'] = '7.4.1';
    const config = plan.get('vite.config.ts').replace("import react from '@vitejs/plugin-react';", "import react from '@vitejs/plugin-react';\nimport { VitePWA } from 'vite-plugin-pwa';")
      .replace('plugins: [react(),', `plugins: [VitePWA({ registerType: 'prompt', includeAssets: [],
      manifest: { name: '${name}', short_name: '${name.slice(0, 12)}', start_url: base, display: 'standalone', icons: [] },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico}'], globIgnores: ['**/config*.js'], importScripts: ['worker-config.js'],
        navigateFallbackDenylist: [/\\/api(?:\\/|$)/], cleanupOutdatedCaches: true,
        runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && /\\/config\\.js$/.test(url.pathname),
          handler: 'NetworkFirst', options: { cacheName: '${name}-public-config', networkTimeoutSeconds: 3,
            expiration: { maxEntries: 1, maxAgeSeconds: 86400 } } }] } }), react(),`);
    plan.set('vite.config.ts', config);
    add('public/worker-config.js', `// Non-secret runtime configuration must exist before the first offline reload.\nself.addEventListener('install', (event) => {\n  event.waitUntil(fetch(new URL('config.js', self.registration.scope), { cache: 'reload' }).then(async (response) => {\n    if (!response.ok) throw new Error('Public configuration unavailable');\n    const cache = await caches.open('${name}-public-config');\n    await cache.put(new URL('config.js', self.registration.scope), response);\n  }));\n});\n`);
    await copyTree('pwa', 'src/shared/pwa');
    plan.set('src/app/App.tsx', plan.get('src/app/App.tsx').replace("import { useState } from 'react';", "import { useState } from 'react';\nimport { PwaUpdate } from '../shared/pwa/PwaUpdate';").replace('<RouterProvider router={router} />', '<RouterProvider router={router} />\n      <PwaUpdate />'));
    add('docs/03-architecture/pwa.md', '# PWA baseline\n\nThe worker precaches the versioned application shell and excludes API navigation.\nA separate network-first cache retains one non-secret config.js response for at most one day, so the shell can boot offline.\nThis explicit worker cache also applies when the HTTP response uses no-store. Never put credentials or user data in config.js.\nActivation requires a visible user action after pending work is saved. No API data cache or durable business outbox is implemented.\nAdd approved app icons before installability checks. Test install, update, offline, eviction, logout, and account switching in supported browsers.\nThose browser checks remain NOT RUN until evidence exists.\n');
  }
  if (withStorybook) {
    Object.assign(scripts.scripts, {
      storybook: 'storybook dev -p 6006',
      'storybook:build': 'storybook build -o dist/storybook',
    });
    Object.assign(dependencies.devDependencies, {
      '@storybook/addon-a11y': '10.6.6',
      '@storybook/addon-docs': '10.6.6',
      '@storybook/react-vite': '10.6.6',
      storybook: '10.6.6',
    });
  }
  add('package.json', json({ name, private: true, version: '0.1.0', type: 'module', ...scripts,
    dependencies: dependencies.dependencies, devDependencies: dependencies.devDependencies,
    overrides: dependencies.overrides }));
  const treeFile = 'docs/03-architecture/project-structure.md';
  const manifestFile = '.bootstrap/files.json';
  const files = [...plan.keys(), treeFile, manifestFile].sort();
  add(treeFile, `# Generated project structure\n\nThis is the generated baseline. Update it when ownership or structure changes.\n\n\`\`\`text\n${renderTree(files, name)}\n\`\`\`\n\nRun \`npm install\` to create \`package-lock.json\`. Build outputs and dependency folders are excluded.\n`);
  add(manifestFile, json({ schemaVersion: 1, generator: 'react-bootstrap', projectName: name,
    profiles: [...(withStorybook ? ['storybook'] : []), ...(withPwa ? ['pwa'] : [])], files }));
  return plan;
}

async function assertNoSymlink(target) {
  let current = path.resolve(target);
  while (true) {
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink()) throw new Error(`Refusing output through a symlink: ${current}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const parent = path.dirname(current);
    if (parent === current) return;
    current = parent;
  }
}

export async function generate({ name, out, dryRun = false, withStorybook = false, framework = 'vite', hostingMode, withPwa = false }) {
  if (!out) throw new Error('Specify --out explicitly. Existing differing files are never overwritten.');
  const output = path.resolve(out);
  await assertNoSymlink(output);
  if (output === skillRoot || output.startsWith(`${skillRoot}${path.sep}`)) {
    throw new Error('Output must be outside the skill directory.');
  }
  const plan = await buildPlan(name, { withStorybook, framework, hostingMode, withPwa });
  const conflicts = [];
  const pending = [];
  // Inspect the entire plan before writing anything; do not partially adopt a project.
  for (const [relative, content] of plan) {
    const target = path.join(output, relative);
    await assertNoSymlink(target);
    try {
      if (await readFile(target, 'utf8') !== content) conflicts.push(relative);
    } catch (error) {
      if (error.code === 'ENOENT') pending.push([target, content]);
      else if (error.code === 'EISDIR') conflicts.push(relative);
      else throw error;
    }
  }
  if (conflicts.length) throw new Error(`Conflicts; no files written:\n${conflicts.map((file) => `  ${file}`).join('\n')}`);
  if (!dryRun) {
    for (const [target, content] of pending) {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content, { flag: 'wx' });
    }
  }
  return { output, files: [...plan.keys()].sort(), created: pending.length,
    unchanged: plan.size - pending.length, dryRun };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || !args.length) {
    console.log('node scaffold.mjs --name my-app --out <directory> [--dry-run] [--tree] [--with-storybook] [--with-pwa]\nNext.js: --framework nextjs --hosting-mode static-export|node-server\nNo installs, git changes, graph builds, or overwrites are performed.');
    return;
  }
  const options = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (['--name', '--out', '--framework', '--hosting-mode'].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${arg}`);
      options[arg === '--hosting-mode' ? 'hostingMode' : arg.slice(2)] = args[++i];
    } else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--tree') options.tree = true;
    else if (arg === '--with-storybook') options.withStorybook = true;
    else if (arg === '--with-pwa') options.withPwa = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.out && options.tree) {
    console.log(renderTree([...(await buildPlan(options.name, options)).keys()], options.name));
    return;
  }
  const result = await generate(options);
  console.log(`${result.dryRun ? 'DRY RUN' : 'GENERATED'} ${result.output}: ${result.created} ${result.dryRun ? 'new' : 'created'}, ${result.unchanged} unchanged.`);
  if (options.tree) console.log(renderTree(result.files, options.name));
  console.log(options.framework === 'nextjs'
    ? 'Next.js source generated. Run npm install, npm run check, and dev-brain init with the recorded hosting mode. Browser and deployment checks remain separate.'
    : 'Files generated; context is not initialized. Next: npm install, review llmwiki, npm run context:setup, then npm run bootstrap:check in the generated directory.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}

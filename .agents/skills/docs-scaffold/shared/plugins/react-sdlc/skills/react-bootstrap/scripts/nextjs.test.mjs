import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan } from './scaffold.mjs';
import { analyzeNextMode } from '../../react-verify/scripts/gate.mjs';

test('Next.js requires a hosting decision and emits a coherent App Router artifact for each mode', async () => {
  await assert.rejects(buildPlan('sample-app', { framework: 'nextjs' }), /hosting-mode/);
  for (const hostingMode of ['static-export', 'node-server']) {
    const plan = await buildPlan('sample-app', { framework: 'nextjs', hostingMode });
    const pkg = JSON.parse(plan.get('package.json'));
    assert.equal(plan.has('vite.config.ts'), false); assert.equal(plan.has('src/app/router/router.tsx'), false);
    assert.ok(plan.has('src/app/about/page.tsx')); assert.ok(plan.has('src/app/healthz/route.ts'));
    assert.deepEqual(analyzeNextMode({ hostingMode, configText: plan.get('next.config.mjs'), scripts: pkg.scripts }).findings, []);
    assert.ok(!plan.get('GEMINI.md').includes('ADVISOR'));
    assert.match(plan.get('Dockerfile'), /COPY --from=verifier/);
    if (hostingMode === 'node-server') assert.match(pkg.scripts.build, /standalone\.mjs/);
    for (const text of plan.values()) assert.doesNotMatch(text, /\{\{(?:PROJECT_NAME|HOSTING_MODE)\}\}/);
  }
});
test('the PWA option uses compatible peers, prompt activation, and no API runtime cache', async () => {
  const plan = await buildPlan('sample-app', { withPwa: true });
  assert.equal(JSON.parse(plan.get('package.json')).devDependencies['vite-plugin-pwa'], '2.0.0');
  assert.match(plan.get('vite.config.ts'), /registerType: 'prompt'/); assert.match(plan.get('vite.config.ts'), /NetworkFirst/);
  assert.match(plan.get('vite.config.ts'), /maxEntries: 1/);
  assert.match(plan.get('src/app/App.tsx'), /<PwaUpdate/);
  await assert.rejects(buildPlan('sample-app', { framework: 'nextjs', hostingMode: 'static-export', withPwa: true }), /separate verified combination/);
});

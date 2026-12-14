// AGENTS.md owns policy. Wrappers contain redirects only.
// --sync repairs wrappers; use dev-brain sync --to for pinned policy.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const mode = process.argv[2] ?? '--check';
if (!['--check', '--sync'].includes(mode)) throw new Error('Use --check or --sync.');
const normalize = (text) => text.replace(/\r\n/g, '\n');
const canonical = normalize(await readFile('AGENTS.md', 'utf8'));
for (const marker of ['global:start', 'global:end', 'profiles:start', 'profiles:end']) {
  if (canonical.split(`<!-- brain:${marker} -->`).length !== 2) throw new Error(`AGENTS.md needs one brain:${marker} marker.`);
}
if (existsSync('brain.lock.json')) {
  if (!existsSync('.brain/snapshot/check-rules.mjs')) throw new Error('Pinned checker missing; restore the snapshot with dev-brain.');
  const result = spawnSync(process.execPath, ['.brain/snapshot/check-rules.mjs'], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
  if (mode === '--sync') console.log('Pinned wrappers match; change policy with dev-brain sync --to.');
} else {
  const derived = {
    'CLAUDE.md': '# Claude instructions\n\n@AGENTS.md\n\nRead and follow [AGENTS.md](./AGENTS.md).\n',
    'CODEX.md': '# Codex instructions\n\nRead and follow [AGENTS.md](./AGENTS.md). Codex reads AGENTS.md natively.\n',
    'GEMINI.md': '# Gemini instructions\n\n@./AGENTS.md\n\nRead and follow [AGENTS.md](./AGENTS.md).\n',
    '.github/copilot-instructions.md': '# Copilot instructions\n\nRead and follow [AGENTS.md](../AGENTS.md).\n',
  };
  const drift = [];
  for (const [name, expected] of Object.entries(derived)) {
    if (mode === '--sync') { await mkdir(path.dirname(name), { recursive: true }); await writeFile(name, expected); }
    else {
      const actual = await readFile(name, 'utf8').catch(() => null);
      if (actual === null || normalize(actual) !== expected) drift.push(name);
    }
  }
  if (drift.length) { console.error(`Rule drift: ${drift.join(', ')}. Run npm run sync:rules to repair wrappers.`); process.exitCode = 1; }
  else console.log(`Agent rules ${mode === '--sync' ? 'synchronized' : 'match'}.`);
}

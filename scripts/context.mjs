// Build and verify project-local context. Never install packages, register editors, or fabricate graph artifacts.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const reportPath = '.bootstrap/context-status.json';
const ignoredDirectories = new Set([
  '.git', 'node_modules', 'dist', 'build', 'coverage', '.bootstrap', '.code-review-graph',
  'graphify-out', '.traceability', '.venv', 'venv', '.tools', '.remember', '.superpowers',
  'playwright-report', 'test-results', '__pycache__',
]);
const wikiNames = ['index.md', 'architecture.md', 'deployment.md', 'conventions.md'];
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const relativePath = (root, file) => path.relative(root, file).split(path.sep).join('/');
const tier = (name, artifact, status, detail, extra = {}) => ({ tier: name, artifact, status, detail, ...extra });

export async function collectContextSnapshot(root) {
  const files = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      const relative = relativePath(root, file);
      if (entry.isSymbolicLink() || ignoredDirectories.has(entry.name) || relative.startsWith('.planning/private/')) continue;
      if (/^(?:\.agents|\.brain|\.claude|\.cursor|\.gemini|\.github\/(?:agents|prompts|skills))(?:\/|$)/.test(relative)) continue;
      if ((entry.name.startsWith('.env') || entry.name === '.deploy.env') && !entry.name.endsWith('.example')) continue;
      if (/\.local(?:\.|$)|\.log$|\.tsbuildinfo$/.test(entry.name)) continue;
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && (/\.(?:[cm]?[jt]sx?|mdx?|qmd|jsonc?|css|scss|html|ya?ml|toml|sql|sh|ps1|txt|xml|prisma|graphql|py|go|rs|java|kt)$/.test(entry.name)
        || /^(?:Dockerfile|\.gitignore|\.gitattributes|\.graphifyignore|\.code-review-graphignore|\.dockerignore|\.npmrc|\.nvmrc|\.editorconfig)$/.test(entry.name))) files.push(file);
    }
  }
  await visit(root);
  const hash = createHash('sha256');
  for (const file of files.sort()) hash.update(relativePath(root, file)).update('\0').update(await readFile(file)).update('\0');
  return { fingerprint: hash.digest('hex'), fileCount: files.length };
}

async function readAst(root) {
  const artifact = '.code-review-graph/graph.db';
  try {
    const bytes = await readFile(path.join(root, artifact));
    if (bytes.length <= 16 || bytes.subarray(0, 16).toString() !== 'SQLite format 3\0') {
      return tier('ast', artifact, 'INVALID', 'The artifact is not a SQLite database.');
    }
    return tier('ast', artifact, 'READY', 'SQLite artifact present; setup must verify populated tool statistics.', { fingerprint: sha256(bytes) });
  } catch (error) {
    return tier('ast', artifact, error.code === 'ENOENT' ? 'MISSING' : 'INVALID', error.message);
  }
}

async function readStructural(root) {
  const artifact = 'graphify-out/graph.json';
  try {
    const bytes = await readFile(path.join(root, artifact));
    const graph = JSON.parse(bytes.toString());
    const edges = graph.links ?? graph.edges;
    if (!Array.isArray(graph.nodes) || !graph.nodes.length || !Array.isArray(edges)) throw new Error('Graph must have populated nodes and a links or edges array.');
    const ids = new Set(graph.nodes.map((node) => node.id));
    if (ids.has(undefined) || ids.has(null) || ids.size !== graph.nodes.length) throw new Error('Graph node IDs must exist and be unique.');
    if (edges.some((edge) => !ids.has(edge.source?.id ?? edge.source) || !ids.has(edge.target?.id ?? edge.target))) throw new Error('Graph contains unresolved edge endpoints.');
    if (graph.failed_sources && Object.keys(graph.failed_sources).length) throw new Error('Graphify reported failed sources.');
    const sources = [];
    for (const node of graph.nodes) {
      if (typeof node.source_file !== 'string' || !node.source_file) continue;
      const absolute = path.resolve(root, node.source_file.replaceAll('\\', '/'));
      const relative = path.relative(root, absolute);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) continue;
      try { if ((await stat(absolute)).isFile()) sources.push(relative.split(path.sep).join('/')); }
      catch { /* Missing paths cannot prove project coverage. */ }
    }
    const hasSource = sources.some((source) => /^src\/.+\.[cm]?[jt]sx?$/.test(source));
    const hasDocs = sources.some((source) => /^(?:docs|llmwiki)\/.+\.(?:md|mdx|qmd)$/.test(source));
    if (!hasSource || !hasDocs) throw new Error('Graph needs coverage of this project\'s src code and docs or llmwiki Markdown.');
    try {
      await stat(path.join(root, 'graphify-out/needs_update'));
      return tier('structural', artifact, 'STALE', 'Graphify marks semantic work pending. Complete that workflow before claiming fresh context.');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    return tier('structural', artifact, 'READY', `${graph.nodes.length} nodes; AST and Markdown structure. Semantic inference is outside this check.`, { fingerprint: sha256(bytes), nodes: graph.nodes.length });
  } catch (error) {
    return tier('structural', artifact, error.code === 'ENOENT' ? 'MISSING' : 'INVALID', error.message);
  }
}

async function readWiki(root) {
  const artifact = 'llmwiki/{index,architecture,deployment,conventions}.md';
  const hash = createHash('sha256');
  for (const name of wikiNames) {
    const file = path.join(root, 'llmwiki', name);
    try {
      const text = await readFile(file, 'utf8');
      const body = text.replace(/^#+.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '').trim();
      if (body.length < 60 || /<!--\s*STUB:|\{\{PROJECT_NAME\}\}|^\s*(?:TODO|TBD)\s*$/im.test(text)) throw new Error(`${name} needs maintained prose, not a stub.`);
      for (const link of text.matchAll(/\]\(([^\s)]+)\)/g)) {
        const href = link[1].split('#')[0];
        if (!href || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href)) continue;
        await stat(path.resolve(path.dirname(file), decodeURIComponent(href)));
      }
      hash.update(name).update('\0').update(text);
    } catch (error) {
      return tier('wiki', artifact, error.code === 'ENOENT' ? 'MISSING' : 'INVALID', `${name}: ${error.message}`);
    }
  }
  return tier('wiki', artifact, 'READY', 'Four nonstub files and their local links verified. An agent must review their factual accuracy.', { fingerprint: hash.digest('hex') });
}

async function execute(command, args, options) {
  return spawnSync(command, args, { ...options, encoding: 'utf8', windowsHide: true, timeout: 180_000, maxBuffer: 8 * 1024 * 1024 });
}

function executionProblem(result) {
  if (result.error?.code === 'ENOENT') return { status: 'NOT RUN', detail: 'CLI is not on PATH. See docs/03-architecture/context-tooling.md for installation.' };
  if (result.error || result.status !== 0) return { status: 'FAILED', detail: result.error?.message ?? `Exit ${result.status}: ${(result.stderr || result.stdout || '').trim().slice(-1000)}` };
  if (/(?:^|\n)\s*Errors:\s*[1-9]\d*/i.test(`${result.stdout}\n${result.stderr}`)) return { status: 'FAILED', detail: 'The CLI reported parsing errors despite a successful exit.' };
  return null;
}

export async function runContext({ root = process.cwd(), mode = 'check', runTool = execute } = {}) {
  if (!['setup', 'check', 'refresh'].includes(mode)) throw new Error('Use setup, check, or refresh.');
  root = path.resolve(root);
  const source = await collectContextSnapshot(root);
  let tiers;
  if (mode === 'check') {
    // Read-only: even `code-review-graph status` can create or migrate a graph.
    tiers = await Promise.all([readAst(root), readStructural(root), readWiki(root)]);
    let previous;
    try { previous = JSON.parse(await readFile(path.join(root, reportPath), 'utf8')); } catch { /* No trusted setup receipt. */ }
    tiers = tiers.map((current) => {
      if (current.status !== 'READY') return current;
      const saved = previous?.tiers?.find((item) => item.tier === current.tier);
      if (!saved || saved.status !== 'READY') return { ...current, status: saved?.status ?? 'STALE', detail: 'No successful setup receipt for this tier. Run npm run context:setup.' };
      if (previous.source?.fingerprint !== source.fingerprint || saved.fingerprint !== current.fingerprint) {
        return { ...current, status: 'STALE', detail: 'Source, documentation, or graph contents changed. Review llmwiki, then run npm run context:refresh.' };
      }
      return current;
    });
  } else {
    const options = { cwd: root, env: { ...process.env,
      CRG_REPO_ROOT: root, CRG_DATA_DIR: path.join(root, '.code-review-graph'),
      GRAPHIFY_OUT: path.join(root, 'graphify-out') } };
    async function invoke(command, args) {
      try { return await runTool(command, args, options); }
      catch (error) { return { status: null, error, stdout: '', stderr: '' }; }
    }
    // Full AST builds include untracked starter files and do not depend on Git history.
    const built = await invoke('code-review-graph', ['build', '--repo', root]);
    let problem = executionProblem(built);
    let ast;
    if (!problem) {
      const status = await invoke('code-review-graph', ['status', '--repo', root]);
      problem = executionProblem(status);
      const nodes = Number(status.stdout?.match(/Nodes:\s*(\d+)/i)?.[1]);
      const files = Number(status.stdout?.match(/Files:\s*(\d+)/i)?.[1]);
      if (!problem && !(nodes > 0 && files > 0)) problem = { status: 'INVALID', detail: 'AST status must report positive Nodes and Files.' };
      if (!problem) {
        ast = await readAst(root);
        if (ast.status === 'READY') ast = { ...ast, nodes, files, detail: `${nodes} nodes across ${files} files; explicit project root verified.` };
      }
    }
    if (problem) ast = tier('ast', '.code-review-graph/graph.db', problem.status, problem.detail);
    const structuralBuild = await invoke('graphify', ['update', '.', '--no-cluster']);
    const structuralProblem = executionProblem(structuralBuild);
    const structural = structuralProblem
      ? tier('structural', 'graphify-out/graph.json', structuralProblem.status, structuralProblem.detail)
      : await readStructural(root);
    tiers = [ast, structural, await readWiki(root)];
    const after = await collectContextSnapshot(root);
    if (source.fingerprint !== after.fingerprint) tiers = tiers.map((item) => item.status === 'READY'
      ? { ...item, status: 'STALE', detail: 'Project files changed during indexing. Review and rerun context:refresh.' } : item);
  }
  const ready = tiers.every((item) => item.status === 'READY');
  const result = { schemaVersion: 1, mode, ready, source, tiers, exitCode: ready ? 0 : 1 };
  if (mode !== 'check') {
    await mkdir(path.join(root, '.bootstrap'), { recursive: true });
    await writeFile(path.join(root, reportPath), `${JSON.stringify(result, null, 2)}\n`);
  }
  return result;
}

async function main() {
  const argument = process.argv[2] ?? '--check';
  if (process.argv.length > 3 || !['--setup', '--check', '--refresh'].includes(argument)) throw new Error('Use node scripts/context.mjs --setup|--check|--refresh.');
  const mode = argument.slice(2);
  if (mode !== 'check') console.log('Building project context with installed CLIs. Package installation and editor registration are separate actions.');
  const result = await runContext({ mode });
  console.log('| Tier | Result | Detail |\n| --- | --- | --- |');
  for (const item of result.tiers) console.log(`| ${item.tier} | ${item.status} | ${item.detail.replaceAll('|', '/').replaceAll('\n', ' ')} |`);
  console.log(result.ready ? 'CONTEXT READY' : 'CONTEXT NOT READY: bootstrap setup is incomplete.');
  process.exitCode = result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}

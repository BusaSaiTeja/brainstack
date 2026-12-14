// Validate declared links and emit delivery evidence without claiming acceptance or deployment.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const defaultRegistry = 'docs/13-traceability/traceability.json';
const defaultOutput = '.traceability/report.json';
const fingerprint = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function readJson(file) {
  const bytes = await readFile(file);
  return { value: JSON.parse(bytes.toString('utf8')), bytes };
}

async function localFile(root, value, errors, label) {
  if (typeof value !== 'string' || !value || path.isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
    errors.push(`${label}: expected a repository-relative file path`); return false;
  }
  const target = path.resolve(root, value);
  const relative = path.relative(root, target);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    errors.push(`${label}: path escapes the repository`); return false;
  }
  try {
    const [actualRoot, actualTarget, info] = await Promise.all([realpath(root), realpath(target), stat(target)]);
    const actualRelative = path.relative(actualRoot, actualTarget);
    if (!info.isFile() || actualRelative === '..' || actualRelative.startsWith(`..${path.sep}`) || path.isAbsolute(actualRelative)) throw new Error('not a local file');
    return true;
  } catch {
    errors.push(`${label}: file is missing or resolves outside the repository: ${value}`); return false;
  }
}

function uniqueId(id, seen, errors, label) {
  if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(id)) {
    errors.push(`${label}: invalid identifier`); return false;
  }
  if (seen.has(id)) { errors.push(`${label}: duplicate identifier ${id}`); return false; }
  seen.add(id); return true;
}

function fieldArray(value, errors, label) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) { errors.push(`${label}: expected an array`); return []; }
  return value;
}

async function deliveryMetadata(root, environment) {
  let event = {};
  if (environment.GITHUB_EVENT_PATH) {
    try { event = JSON.parse(await readFile(environment.GITHUB_EVENT_PATH, 'utf8')); } catch { /* Evidence remains unavailable. */ }
  }
  const git = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true });
  const gitStatus = spawnSync('git', ['status', '--porcelain=v1', '--untracked-files=normal'], { cwd: root, encoding: 'utf8', windowsHide: true });
  const candidate = environment.GITHUB_SHA || (git.status === 0 ? git.stdout.trim() : '');
  const commit = /^[a-f0-9]{7,64}$/i.test(candidate) ? candidate : null;
  const messages = [event.pull_request?.body, event.head_commit?.message,
    ...(Array.isArray(event.commits) ? event.commits.map((item) => item.message) : [])]
    .filter((item) => typeof item === 'string').join('\n');
  const githubReferences = [...messages.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?[\s]+((?:[\w.-]+\/[\w.-]+)?#\d+)\b/gi)].map((match) => match[1]);
  const allowedJiraKeys = (environment.TRACE_JIRA_PROJECT_KEYS ?? '').split(',').map((key) => key.trim()).filter((key) => /^[A-Z][A-Z0-9]{1,19}$/.test(key));
  const jiraReferences = [...messages.matchAll(/\b([A-Z][A-Z0-9]{1,19})-([1-9]\d*)\b/g)]
    .filter((match) => allowedJiraKeys.includes(match[1])).map((match) => match[0]);
  const issueReferences = [...new Set([...githubReferences, ...jiraReferences])];
  const ci = environment.GITHUB_ACTIONS === 'true' && /^\d+$/.test(environment.GITHUB_RUN_ID ?? '');
  const outcome = ci && ['success', 'failure', 'skipped', 'cancelled'].includes(environment.TRACE_TEST_RESULT)
    ? environment.TRACE_TEST_RESULT : 'not-reported';
  return {
    commit,
    worktreeDirty: gitStatus.status === 0 ? Boolean(gitStatus.stdout.trim()) : null,
    pullRequest: Number.isSafeInteger(event.pull_request?.number) ? event.pull_request.number : null,
    issueReferences,
    issueEvidence: 'GitHub closing keywords and explicitly configured Jira project keys are parsed from event text; tracker state is not queried.',
    testSuite: { outcome, scope: 'Whole CI test command; file links below do not prove each acceptance criterion.' },
    runUrl: ci && /^https:\/\/[\w.-]+$/.test(environment.GITHUB_SERVER_URL ?? '') && /^[\w.-]+\/[\w.-]+$/.test(environment.GITHUB_REPOSITORY ?? '')
      ? `${environment.GITHUB_SERVER_URL}/${environment.GITHUB_REPOSITORY}/actions/runs/${environment.GITHUB_RUN_ID}` : null,
  };
}

export async function inspectTraceability(root = process.cwd(), environment = process.env) {
  root = path.resolve(root);
  const errors = [];
  const warnings = [];
  let registry;
  let registryBytes;
  try { ({ value: registry, bytes: registryBytes } = await readJson(path.join(root, defaultRegistry))); }
  catch (error) { return { ok: false, errors: [`Registry unavailable or invalid: ${error.message}`], warnings, report: null }; }
  const legacy = Array.isArray(registry.units);
  if (!legacy && (!Array.isArray(registry.capabilities) || !Array.isArray(registry.requirements))) errors.push('Registry must contain capabilities and requirements arrays, or legacy units.');
  const capabilities = legacy ? registry.units : fieldArray(registry.capabilities, errors, 'capabilities');
  const capabilityIds = new Set();
  for (const [index, capability] of capabilities.entries()) {
    if (!capability || typeof capability !== 'object') { errors.push(`capability ${index}: expected an object`); continue; }
    uniqueId(capability.id, capabilityIds, errors, `capability ${index}`);
    for (const source of fieldArray(capability.sourceFiles, errors, `${capability.id}.sourceFiles`)) await localFile(root, source, errors, `${capability.id}.sourceFiles`);
    for (const evidence of fieldArray(capability.verificationEvidence, errors, `${capability.id}.verificationEvidence`)) {
      await localFile(root, typeof evidence === 'string' ? evidence : evidence?.path, errors, `${capability.id}.verificationEvidence`);
    }
    for (const endpoint of fieldArray(capability.endpoints ?? capability.apiOperations, errors, `${capability.id}.operations`)) {
      if (typeof endpoint !== 'string' || !/^(?:(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) \/\S+|[A-Za-z][A-Za-z0-9_.-]*)$/.test(endpoint)) errors.push(`${capability.id}: invalid method/path or operation ID: ${String(endpoint)}`);
    }
  }
  if (legacy && registry.artifacts && typeof registry.artifacts === 'object') {
    for (const [name, value] of Object.entries(registry.artifacts)) await localFile(root, value, errors, `artifacts.${name}`);
  }
  let requirements = legacy ? [] : fieldArray(registry.requirements, errors, 'requirements');
  let requirementsSource;
  let requirementsBytes = null;
  try {
    const supplementary = await readJson(path.join(root, 'docs/13-traceability/requirements.json'));
    if (!legacy && requirements.length) errors.push('Use either inline or supplemental requirements, not both.');
    requirements = fieldArray(supplementary.value.requirements, errors, 'supplemental requirements');
    requirementsSource = supplementary.value.requirementsSource;
    requirementsBytes = supplementary.bytes;
  } catch (error) {
    if (error.code !== 'ENOENT') errors.push(`Supplemental requirements are invalid: ${error.message}`);
  }
  let sourceText = '';
  if (requirementsSource && await localFile(root, requirementsSource, errors, 'requirementsSource')) sourceText = await readFile(path.resolve(root, requirementsSource), 'utf8');
  const requirementIds = new Set();
  const coverage = [];
  for (const [index, requirement] of requirements.entries()) {
    if (!requirement || typeof requirement !== 'object') { errors.push(`requirement ${index}: expected an object`); continue; }
    uniqueId(requirement.id, requirementIds, errors, `requirement ${index}`);
    if (requirementsSource && !sourceText.includes(`| ${requirement.id} |`)) errors.push(`${requirement.id}: identifier is absent from requirementsSource`);
    const mapped = fieldArray(requirement.capabilityIds, errors, `${requirement.id}.capabilityIds`);
    for (const id of mapped) if (!capabilityIds.has(id)) errors.push(`${requirement.id}: unknown capability ${String(id)}`);
    const evidence = fieldArray(requirement.verificationEvidence, errors, `${requirement.id}.verificationEvidence`).map((item) => typeof item === 'string' ? item : item?.path);
    for (const file of evidence) await localFile(root, file, errors, `${requirement.id}.verificationEvidence`);
    const workItems = fieldArray(requirement.workItems, errors, `${requirement.id}.workItems`);
    if (workItems.some((item) => typeof item !== 'string' || !item.trim())) errors.push(`${requirement.id}: work items must be nonempty strings`);
    coverage.push({ id: requirement.id, capabilityIds: mapped, verificationEvidence: evidence, workItems, notes: requirement.notes ?? null });
  }
  for (const capability of capabilities) {
    for (const id of fieldArray(capability?.requirementIds, errors, `${capability?.id}.requirementIds`)) if (!requirementIds.has(id)) errors.push(`${capability?.id}: unknown requirement ${String(id)}`);
  }
  const sourceRequirements = [...sourceText.matchAll(/^\|\s*(FR-\d+)\s*\|/gm)].map((match) => match[1]);
  const missingRequirements = sourceRequirements.filter((id) => !requirementIds.has(id));
  const unmapped = coverage.filter((item) => !item.capabilityIds.length).map((item) => item.id);
  if (missingRequirements.length) warnings.push(`Requirements absent from the registry: ${missingRequirements.join(', ')}`);
  if (unmapped.length) warnings.push(`Requirements without mapped capabilities: ${unmapped.join(', ')}`);
  const relatedCapabilities = capabilities.filter((capability) => capability && typeof capability === 'object').map((capability) => ({
    id: capability.id,
    routes: capability.routes ?? (capability.route ? [capability.route] : []),
    apiOperations: capability.endpoints ?? capability.apiOperations ?? [],
    dataEntities: capability.tables ?? capability.dataEntities ?? [],
    sourceFiles: capability.sourceFiles ?? [],
    verificationEvidence: capability.verificationEvidence ?? [],
  }));
  let contractLinks = [];
  try {
    const links = await readJson(path.join(root, 'docs/13-traceability/openapi-links.json'));
    contractLinks = fieldArray(links.value.links, errors, 'openapi links');
    let inventory;
    try { ({ value: inventory } = await readJson(path.join(root, '.traceability/openapi-inventory.json'))); }
    catch { errors.push('OpenAPI inventory unavailable; run npm run api:check before checking contract links.'); }
    if (inventory && !Array.isArray(inventory.contracts)) errors.push('OpenAPI inventory has no contracts array.');
    for (const [index, link] of contractLinks.entries()) {
      if (!link || typeof link !== 'object') { errors.push(`openapi link ${index}: expected an object`); continue; }
      const capability = capabilities.find((item) => item?.id === link.capabilityId);
      if (!capability) errors.push(`openapi link ${index}: unknown capability ${String(link.capabilityId)}`);
      if (!await localFile(root, link.contract, errors, `openapi link ${index}.contract`)) continue;
      if (!(capability?.endpoints ?? capability?.apiOperations ?? []).includes(link.sourceOperation)) errors.push(`openapi link ${index}: source operation is not declared on ${String(link.capabilityId)}`);
      const contract = inventory?.contracts?.find((item) => item.path === link.contract);
      if (!contract) { errors.push(`openapi link ${index}: contract missing from the verified inventory`); continue; }
      const actualHash = fingerprint(await readFile(path.resolve(root, link.contract)));
      if (contract.sha256 !== actualHash) errors.push(`openapi link ${index}: contract inventory is stale; run npm run api:check`);
      if (!contract.operations?.some((operation) => operation.method.toUpperCase() === link.method && operation.path === link.path)) errors.push(`openapi link ${index}: operation is absent from the verified inventory`);
    }
  } catch (error) {
    if (error.code !== 'ENOENT') errors.push(`OpenAPI links are invalid: ${error.message}`);
  }
  const delivery = await deliveryMetadata(root, environment);
  for (const requirement of coverage) requirement.deliveryIssueReferences = requirement.workItems.filter((item) => delivery.issueReferences.includes(item));
  const report = {
    schemaVersion: 1,
    scope: 'Declared references only. File existence does not prove API parity, requirement acceptance, test execution, or deployment.',
    registry: { path: defaultRegistry, sha256: fingerprint(registryBytes), supplementalSha256: requirementsBytes ? fingerprint(requirementsBytes) : null },
    delivery,
    requirements: coverage,
    capabilities: relatedCapabilities,
    openapiLinks: contractLinks,
    gaps: { missingRequirements, unmappedRequirements: unmapped, testsNotMapped: coverage.filter((item) => !item.verificationEvidence.length).map((item) => item.id) },
  };
  return { ok: errors.length === 0, errors, warnings, report };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--check', '--report'].includes(args[0])) throw new Error('Use --check or --report.');
  const result = await inspectTraceability();
  for (const error of result.errors) console.error(`ERROR: ${error}`);
  for (const warning of result.warnings) console.warn(`GAP: ${warning}`);
  if (!result.ok) { process.exitCode = 1; return; }
  if (args[0] === '--report') {
    await mkdir(path.dirname(defaultOutput), { recursive: true });
    await writeFile(defaultOutput, `${JSON.stringify(result.report, null, 2)}\n`);
    console.log(`Traceability evidence written to ${defaultOutput}.`);
  }
  console.log(`Traceability links verified: ${result.report.requirements.length} requirements, ${result.report.capabilities.length} capabilities. Acceptance and deployment remain unverified.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}

#!/usr/bin/env node
// Preview by default. Generate into an isolated staging folder; never replace differing product files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function walk(root, rel = '') {
  return fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap((entry) => {
    const p = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Template symlink: ${p}`);
    return entry.isDirectory() ? walk(root, p) : [p];
  });
}
function noLinks(target) {
  let current = path.resolve(target);
  while (true) {
    try { if (fs.lstatSync(current).isSymbolicLink()) throw new Error(`Refusing symlink output: ${current}`); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (path.dirname(current) === current) return;
    current = path.dirname(current);
  }
}
export function buildFlutterPlan({ name, mode }) {
  if (!/^[a-z][a-z0-9_]*$/.test(name || '')) throw new Error('Use the actual Dart package name with --name.');
  if (mode !== 'new-bloc') throw new Error('--mode must be new-bloc.');
  const files = new Map();
  const add = (rel, content) => {
    let text = content.replaceAll('package:my_app/', `package:${name}/`).replace(/^name: my_app$/m, `name: ${name}`).replace(/\r\n/g, '\n');
    if (rel.endsWith('.dart')) {
      const group = (line) => line.startsWith("import 'dart:") ? 0 : line.startsWith("import 'package:") ? 1 : 2;
      const imports = [...text.matchAll(/^import .+;$/gm)].map((m) => m[0]).sort((a, b) => group(a) - group(b) || (a < b ? -1 : a > b ? 1 : 0));
      text = text.replace(/^import .+;$/gm, () => imports.shift());
    }
    files.set(rel, text);
  };
  for (const rel of ['analysis_options.yaml', '.brownfield.yaml', 'build.yaml']) add(rel, fs.readFileSync(path.join(skill, rel), 'utf8'));
  for (const rel of walk(path.join(skill, 'tools'))) add(`tools/${rel}`, fs.readFileSync(path.join(skill, 'tools', rel), 'utf8'));
  add('tools/flutter_toolchain.json', JSON.stringify({ flutter: '3.41.6', dart: '3.11.4' }, null, 2) + '\n');
  add('tools/flutter_gate.json', JSON.stringify({ packages: [], notApplicable: [] }, null, 2) + '\n');
  const templates = path.join(skill, 'templates');
  for (const rel of walk(templates)) {
    if (['pubspec.new-bloc.yaml', 'android-signing.gradle.kts'].includes(rel)) continue;
    const dest = rel === 'l10n.yaml' || rel.startsWith('integration_test/') ? rel
      : rel.endsWith('.arb') ? `lib/l10n/arb/${path.posix.basename(rel)}` : `lib/${rel}`;
    add(dest, fs.readFileSync(path.join(templates, rel), 'utf8'));
  }
  add('pubspec.yaml', fs.readFileSync(path.join(templates, 'pubspec.new-bloc.yaml'), 'utf8'));
  add('lib/main.dart', `export 'main_dev.dart' show main;\n`);
  add('lib/core/result.dart', fs.readFileSync(path.join(skill, 'resources/result.dart'), 'utf8'));
  for (const rel of walk(path.join(skill, 'resources/test'))) add(`test/${rel}`, fs.readFileSync(path.join(skill, 'resources/test', rel), 'utf8'));
  add('.gitignore', 'build/\n.dart_tool/\n.env*\n*.jks\n*.keystore\n*.p12\nandroid/key.properties\n.brain/evidence/\n.brain/backup/\n.brain/.journal.json\n');
  add('docs/README.md', '# Product documentation\n\nUse the document catalog selected by dev-brain init.\nCreate the PRD, application design, architecture, security, API/data design, testing, review, deployment, and operations documents through their dedicated writers.\nEmpty templates do not establish acceptance.\n');
  add('README.md', `# ${name}\n\nNew BLoC foundation. Merge this staging result into an approved Flutter substrate.\nRun flutter pub get, flutter gen-l10n, dart format, flutter analyze --fatal-infos, and flutter test.\nRun device integration tests before release. Configure flavors and release signing separately.\nRun dev-brain init --profile mobile-flutter-bloc with recorded identity and offline decisions.\n`);
  return files;
}
export function generateFlutter({ name, mode, out, apply = false }) {
  if (!out) throw new Error('Specify --out explicitly.');
  const target = path.resolve(out); noLinks(target);
  if (target === skill || target.startsWith(skill + path.sep)) throw new Error('Output must be outside the skill.');
  const plan = buildFlutterPlan({ name, mode });
  const pending = [], conflicts = [];
  for (const [rel, text] of plan) {
    const file = path.join(target, rel); noLinks(file);
    if (!fs.existsSync(file)) pending.push([file, text]);
    else if (!fs.statSync(file).isFile() || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) conflicts.push(rel);
  }
  if (conflicts.length) throw new Error(`Conflicts; nothing was written: ${conflicts.join(', ')}`);
  if (apply) for (const [file, text] of pending) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, { flag: 'wx' }); }
  return { target, mode, files: [...plan.keys()], created: apply ? pending.length : 0, pending: pending.length, preview: !apply };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const opts = {};
    const args = process.argv.slice(2);
    if (!args.length || args.includes('--help')) console.log('node scaffold.mjs --mode new-bloc --name <package_name> --out <staging-directory> [--apply]');
    else {
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '--apply') opts.apply = true;
        else if (['--name', '--mode', '--out'].includes(args[i]) && args[i + 1] && !args[i + 1].startsWith('--')) opts[args[i].slice(2)] = args[++i];
        else throw new Error(`Invalid argument ${args[i]}`);
      }
      console.log(JSON.stringify(generateFlutter(opts), null, 2));
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

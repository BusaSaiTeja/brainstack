import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { buildFlutterPlan, generateFlutter } from './scaffold.mjs';

test('BLoC generation previews without writing, applies, and repeats without changes', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flutter-bloc-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const opts = { name: 'product', mode: 'new-bloc', out: root };
  const preview = generateFlutter(opts);
  assert.ok(preview.pending > 0);
  assert.equal(preview.created, 0);
  assert.deepEqual(fs.readdirSync(root), []);
  const applied = generateFlutter({ ...opts, apply: true });
  assert.equal(applied.created, preview.pending);
  assert.match(fs.readFileSync(path.join(root, 'pubspec.yaml'), 'utf8'), /flutter_bloc:/);
  const again = generateFlutter({ ...opts, apply: true });
  assert.equal(again.created, 0);
  assert.equal(again.pending, 0);
});
test('retired Provider mode fails before writing any project files', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flutter-retired-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'pubspec.yaml'), 'product-owned');
  assert.throws(() => generateFlutter({ name: 'product', mode: 'adopt-provider', out: root, apply: true }), /--mode must be new-bloc/);
  assert.deepEqual(fs.readdirSync(root), ['pubspec.yaml']);
  assert.equal(fs.readFileSync(path.join(root, 'pubspec.yaml'), 'utf8'), 'product-owned');
});
test('new BLoC generation replaces package names, includes integration and gate resources, and refuses conflicts', (t) => {
  const plan = buildFlutterPlan({ name: 'sample_app', mode: 'new-bloc' });
  assert.ok(plan.has('lib/core/result.dart')); assert.ok(plan.has('integration_test/app_test.dart')); assert.ok(plan.has('tools/flutter_gate.dart'));
  for (const text of plan.values()) assert.doesNotMatch(text, /package:my_app\//);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flutter-new-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'pubspec.yaml'), 'product-owned');
  assert.throws(() => generateFlutter({ name: 'sample_app', mode: 'new-bloc', out: root, apply: true }), /Conflicts/);
  assert.deepEqual(fs.readdirSync(root), ['pubspec.yaml']);
});

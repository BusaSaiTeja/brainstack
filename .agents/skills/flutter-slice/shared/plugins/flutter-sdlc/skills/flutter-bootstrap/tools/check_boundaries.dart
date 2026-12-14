// Boundary check for a Flutter host app and its owned or vendored packages.
//
// Usage: dart run tools/check_boundaries.dart [--root <dir>]
//
// Exit codes: 0 = PASS, 1 = FAIL, 2 = NOT RUN (no rule had anything to
// check). A run that checked nothing never exits 0: a gate must not report a
// skipped boundary check as a pass.
//
// Rules:
//   B1 features  lib/features/<a>/** must not import package:<host>/features/<b>/
//                when <b> != <a>. Shared code goes through lib/core or lib/shared.
//   B2 layers    lib/features/** must not import storage plugins directly, and
//                lib/features/*/presentation/** must not import package:dio.
//                Repositories own data access (rules/stack/flutter.md).
//   B3 packages  packages/<p>/{lib,test}/** must not import package:<host>/ and
//                must not use a relative import that leaves packages/<p>/.
//
// B1 and B2 apply when lib/features/ exists (new-bloc layout). B3 applies when
// packages/*/pubspec.yaml exists (apps with owned or vendored modules).
import 'dart:io';

const _storagePackages = <String>[
  'flutter_secure_storage',
  'shared_preferences',
  'hive',
  'hive_flutter',
  'hive_ce',
  'hive_ce_flutter',
];

final _importPattern = RegExp(r'''^\s*(?:import|export)\s+['"]([^'"]+)['"]''');

void main(List<String> args) {
  var root = '.';
  for (var i = 0; i < args.length; i++) {
    if (args[i] == '--root' && i + 1 < args.length) {
      root = args[++i];
    } else {
      stderr.writeln(
        'usage: dart run tools/check_boundaries.dart [--root <dir>]',
      );
      exit(64);
    }
  }
  exit(runBoundaryCheck(root, stdout.writeln, stderr.writeln));
}

/// Runs every applicable rule under [root] and returns the exit code.
int runBoundaryCheck(
  String root,
  void Function(String) out,
  void Function(String) err,
) {
  final hostName = _packageName(File('$root/pubspec.yaml'));
  if (hostName == null) {
    out('check_boundaries: NOT RUN - no pubspec.yaml name under $root.');
    return 2;
  }
  final violations = <String>[];
  var rulesRun = 0;

  final features = Directory('$root/lib/features');
  if (features.existsSync()) {
    rulesRun += 2;
    for (final file in _dartFiles(features)) {
      final rel = _relative(root, file.path);
      final ownFeature = rel.split('/')[2];
      final inPresentation = rel.split('/').contains('presentation');
      _eachImport(file, (line, uri) {
        final crossFeature = RegExp(
          '^package:$hostName/features/([^/]+)/',
        ).firstMatch(uri);
        if (crossFeature != null && crossFeature.group(1) != ownFeature) {
          violations.add(
            '$rel:$line B1 imports feature "${crossFeature.group(1)}" '
            'from feature "$ownFeature"; route it through lib/core or lib/shared',
          );
        }
        for (final storage in _storagePackages) {
          if (uri.startsWith('package:$storage/')) {
            violations.add(
              '$rel:$line B2 imports $storage; only lib/core/storage adapters '
              'may import storage plugins',
            );
          }
        }
        if (inPresentation && uri.startsWith('package:dio/')) {
          violations.add(
            '$rel:$line B2 imports dio in presentation; call a repository',
          );
        }
      });
    }
    out(
      'check_boundaries: B1 features and B2 layers checked under lib/features.',
    );
  } else {
    out('check_boundaries: B1/B2 NOT APPLICABLE - no lib/features directory.');
  }

  final packagesDir = Directory('$root/packages');
  final packageRoots = packagesDir.existsSync()
      ? packagesDir
            .listSync()
            .whereType<Directory>()
            .where((d) => File('${d.path}/pubspec.yaml').existsSync())
            .toList()
      : <Directory>[];
  if (packageRoots.isNotEmpty) {
    rulesRun += 1;
    for (final package in packageRoots) {
      final packageRoot = Directory(package.path).absolute.uri;
      for (final sub in const ['lib', 'test']) {
        final dir = Directory('${package.path}/$sub');
        if (!dir.existsSync()) continue;
        for (final file in _dartFiles(dir)) {
          final rel = _relative(root, file.path);
          _eachImport(file, (line, uri) {
            if (uri.startsWith('package:$hostName/')) {
              violations.add(
                '$rel:$line B3 package imports host package "$hostName"',
              );
            }
            if (!uri.contains(':')) {
              final target = file.absolute.uri.resolve(uri);
              if (!target.path.startsWith(packageRoot.path)) {
                violations.add(
                  '$rel:$line B3 relative import "$uri" leaves its package',
                );
              }
            }
          });
        }
      }
    }
    out(
      'check_boundaries: B3 packages checked for '
      '${packageRoots.length} package(s) under packages/.',
    );
  } else {
    out('check_boundaries: B3 NOT APPLICABLE - no packages/*/pubspec.yaml.');
  }

  if (rulesRun == 0) {
    out('check_boundaries: NOT RUN - no rule applied to this layout.');
    return 2;
  }
  if (violations.isNotEmpty) {
    err('check_boundaries: FAIL - ${violations.length} violation(s):');
    violations.forEach(err);
    return 1;
  }
  out('check_boundaries: PASS - no boundary violations.');
  return 0;
}

String? _packageName(File pubspec) {
  if (!pubspec.existsSync()) return null;
  return RegExp(
    r'^name:\s*(\S+)',
    multiLine: true,
  ).firstMatch(pubspec.readAsStringSync())?.group(1);
}

Iterable<File> _dartFiles(Directory dir) => dir
    .listSync(recursive: true)
    .whereType<File>()
    .where((f) => f.path.endsWith('.dart'));

void _eachImport(File file, void Function(int line, String uri) visit) {
  final lines = file.readAsLinesSync();
  for (var i = 0; i < lines.length; i++) {
    final match = _importPattern.firstMatch(lines[i]);
    if (match != null) visit(i + 1, match.group(1)!);
  }
}

String _relative(String root, String path) {
  final normalizedRoot = Directory(root).absolute.path.replaceAll(r'\', '/');
  final normalized = File(path).absolute.path.replaceAll(r'\', '/');
  final prefix = normalizedRoot.endsWith('/')
      ? normalizedRoot
      : '$normalizedRoot/';
  return normalized.startsWith(prefix)
      ? normalized.substring(prefix.length)
      : normalized;
}

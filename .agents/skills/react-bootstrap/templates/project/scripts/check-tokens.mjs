// Source audit: raw colors and stock palette utilities belong in the token source.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const failures = [];
const colors = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\s*\(|\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|divide|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?\b/i;
async function visit(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, item.name);
    if (item.isDirectory() && item.name !== '__tests__') await visit(file);
    else if (item.isFile() && /\.(?:tsx?|css)$/.test(file) && file.replaceAll('\\', '/') !== 'src/styles/tokens.css') {
      const source = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ''));
      source.split('\n').forEach((line, i) => {
        if (!line.trimStart().startsWith('//') && colors.test(line)) failures.push(`${file}:${i + 1}`);
      });
    }
  }
}
await visit('src');
if (failures.length) {
  console.error(`Use semantic tokens; color literals belong in src/styles/tokens.css:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else console.log('Token audit passed.');

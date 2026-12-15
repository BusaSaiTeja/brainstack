import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import type { Plugin } from 'vite';
import { lessonMarkup, readLesson, validateContent } from './lesson-content.ts';

export function viteLessons(): Plugin {
  const relativePath = (path: string) => relative(process.cwd(), path).replaceAll('\\', '/');
  const metadataId = '\0brainstack-lesson:';

  return {
    name: 'brainstack-lessons',
    enforce: 'pre',
    buildStart() {
      validateContent();
    },
    async resolveId(id, importer) {
      if (!id.endsWith('.mdx?lesson')) return;
      const resolved = await this.resolve(id.slice(0, -'?lesson'.length), importer, { skipSelf: true });
      if (resolved) return `${metadataId}${resolved.id}`;
    },
    async load(id) {
      if (!id.startsWith(metadataId)) return;
      const file = id.slice(metadataId.length);
      const path = relativePath(file);
      if (!path.startsWith('content/')) return;
      this.addWatchFile(file);
      const { lesson, body } = readLesson(await readFile(file, 'utf8'), path);
      return `export default ${JSON.stringify({ ...lesson, searchText: body.replace(/<[^>]*>/g, ' ') })};`;
    },
    transform(source, id) {
      if (!id.endsWith('.mdx') || id.startsWith(metadataId)) return;
      const path = relativePath(id);
      if (path.startsWith('content/')) return lessonMarkup(source, path);
    },
  };
}

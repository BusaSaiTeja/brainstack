import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { headingId } from '../src/shared/content/schema.ts';
import type { Heading, Lesson } from '../src/shared/content/schema.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const slug = '[a-z0-9]+(?:-[a-z0-9]+)*';
const lessonFile = new RegExp(`^content/(${slug})/(${slug})/([0-9]{2}-${slug})\\.mdx$`);
const sectionTitles = ['TL;DR', 'Why it matters', 'Core concepts', 'Diagram', 'Code example', 'Common mistakes', 'Cheat sheet', 'Practice'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

function isSource(value: unknown): value is Lesson['sources'][number] {
  return isRecord(value) && isText(value.title) && typeof value.url === 'string'
    && URL.canParse(value.url) && new URL(value.url).protocol === 'https:';
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value);
}

function readSections(body: string) {
  const headings: Heading[] = [];
  let fence = '';
  let summary = '';
  let inSummary = false;
  for (const line of body.split('\n')) {
    const opening = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (opening && (!fence || (opening[0] === fence[0] && opening.length >= fence.length))) {
      fence = fence ? '' : opening;
      continue;
    }
    if (fence) continue;
    const title = /^## (\S.*)$/.exec(line)?.[1]?.trim();
    if (title) {
      headings.push({ title, id: headingId(title) });
      inSummary = title === 'TL;DR';
    } else if (inSummary && line.trim()) {
      summary = [summary, line.trim()].filter(Boolean).join(' ');
    }
  }
  return { summary, headings };
}

export function readLesson(source: string, path: string) {
  const match = lessonFile.exec(path);
  const frontmatter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source.replaceAll('\r\n', '\n'));
  if (!match || !frontmatter) throw new Error(`${path} needs a numbered lesson filename and YAML frontmatter.`);

  const [, domain, topic, file] = match;
  const data: unknown = parse(frontmatter[1]);
  if (!isRecord(data)) throw new Error(`${path} needs frontmatter fields.`);
  const { title, order, level, tags, status, updated, origin, sources, related } = data;
  if (data.domain !== domain || data.topic !== topic || typeof order !== 'number' || order < 1
    || order !== Number(file.slice(0, 2)) || !isText(title)
    || (level !== 'beginner' && level !== 'intermediate' && level !== 'advanced')
    || !isTextList(tags) || !tags.length || (status !== 'draft' && status !== 'published')
    || !isDate(updated) || (origin !== 'notion' && origin !== 'web' && origin !== 'manual' && origin !== 'mixed')
    || (origin === 'notion' && !isText(data.notionId))
    || !Array.isArray(sources) || !sources.length || !sources.every(isSource) || !isTextList(related)) {
    throw new Error(`${path} has missing or invalid frontmatter fields.`);
  }

  const body = source.replaceAll('\r\n', '\n').slice(frontmatter[0].length);
  const { summary, headings } = readSections(body);
  const indices = headings.map(({ title }) => sectionTitles.indexOf(title));
  if (!summary || indices[0] !== 0 || !indices.includes(3)
    || indices.some((index, i) => index < 0 || (i > 0 && index <= indices[i - 1]))) {
    throw new Error(`${path} needs a TL;DR and diagram, with lesson sections in template order.`);
  }

  const lesson: Lesson = {
    id: `${domain}/${topic}/${file}`, title, domain, topic, order, level,
    tags, status, updated, origin, sources, related, summary, headings,
  };
  return { lesson, body };
}

export function validateContent() {
  const groups = new Set(globSync('content/**/_*.json', { cwd: root }).map(path => path.replaceAll('\\', '/')));
  const lessons = globSync('content/**/*.mdx', { cwd: root }).map((file) => {
    const path = file.replaceAll('\\', '/');
    const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    return readLesson(source, path).lesson;
  });
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const orders = new Set<string>();
  for (const lesson of lessons) {
    const { domain, topic, order, id } = lesson;
    if (!groups.has(`content/${domain}/_domain.json`) || !groups.has(`content/${domain}/${topic}/_topic.json`)) {
      throw new Error(`${id} requires both domain and topic metadata.`);
    }
    const key = `${domain}/${topic}/${order}`;
    if (orders.has(key)) throw new Error(`Duplicate lesson order for ${key}.`);
    orders.add(key);
    for (const relation of lesson.related) {
      const target = byId.get(relation);
      if (!target || target.id === id || (lesson.status === 'published' && target.status !== 'published')) {
        throw new Error(`${id} has an invalid related lesson: ${relation}.`);
      }
    }
  }
  return lessons;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(`Validated ${validateContent().length} lessons.`);
}

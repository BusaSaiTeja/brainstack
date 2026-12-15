import MiniSearch from 'minisearch';
import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { Group, Lesson } from '../shared/content/schema';

type SearchableLesson = Lesson & { searchText: string };
type NoteComponent = ComponentType<{ components: Record<string, unknown> }>;

const metadata = import.meta.glob<SearchableLesson>('/content/*/*/*.mdx', { eager: true, query: '?lesson', import: 'default' });
const files = import.meta.glob<{ default: NoteComponent }>('/content/*/*/*.mdx');
const domains = import.meta.glob<Group>('/content/*/_domain.json', { eager: true, import: 'default' });
const topics = import.meta.glob<Group>('/content/*/*/_topic.json', { eager: true, import: 'default' });

export const lessons = Object.entries(metadata)
  .filter(([, lesson]) => lesson.status === 'published')
  .map(([file, lesson]) => ({
    ...lesson,
    Note: lazy(files[file]),
    domainInfo: domains[`/content/${lesson.domain}/_domain.json`],
    topicInfo: topics[`/content/${lesson.domain}/${lesson.topic}/_topic.json`],
  }))
  .sort((a, b) => a.domainInfo.order - b.domainInfo.order || a.domain.localeCompare(b.domain)
    || a.topicInfo.order - b.topicInfo.order || a.topic.localeCompare(b.topic) || a.order - b.order);

export type LibraryLesson = (typeof lessons)[number];

type Topic = { id: string; domain: string; info: Group; domainInfo: Group; lessons: LibraryLesson[] };
const byTopic = new Map<string, Topic>();
for (const lesson of lessons) {
  const id = `${lesson.domain}/${lesson.topic}`;
  const topic = byTopic.get(id) ?? {
    id, domain: lesson.domain, info: lesson.topicInfo, domainInfo: lesson.domainInfo, lessons: [],
  };
  topic.lessons.push(lesson);
  byTopic.set(id, topic);
}

export type Subject = Topic & { topics: Topic[]; lessonCount: number };

export const subjects: Subject[] = Array.from(byTopic.values())
  .filter(topic => !topic.info.subject || !byTopic.has(`${topic.domain}/${topic.info.subject}`))
  .map(topic => {
    const topics = [topic, ...Array.from(byTopic.values()).filter(group =>
      `${group.domain}/${group.info.subject}` === topic.id && group.id !== topic.id)];
    return { ...topic, topics, lessonCount: topics.reduce((total, group) => total + group.lessons.length, 0) };
  });

export function getTopic(id: string) {
  return byTopic.get(id);
}

export function getSubject(id: string) {
  return subjects.find(subject => subject.topics.some(topic => topic.id === id));
}

const searchIndex = new MiniSearch<SearchableLesson>({
  fields: ['title', 'topic', 'summary', 'tags', 'searchText'],
  searchOptions: { prefix: true, boost: { title: 4, topic: 3, summary: 2, tags: 2 } },
});
searchIndex.addAll(lessons);

const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));

export function getLesson(id: string) {
  return byId.get(id);
}

export function searchLessons(query: string) {
  return searchIndex.search(query).flatMap(({ id }) => byId.get(id) ?? []).slice(0, 8);
}

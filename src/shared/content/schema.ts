export type LessonSource = { title: string; url: string };
export type Heading = { id: string; title: string };

export type Lesson = {
  id: string;
  title: string;
  domain: string;
  topic: string;
  order: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  status: 'draft' | 'published';
  updated: string;
  origin: 'notion' | 'web' | 'manual' | 'mixed';
  notionId?: string;
  sources: LessonSource[];
  related: string[];
  summary: string;
  headings: Heading[];
};

export type Group = { title: string; description: string; order: number; icon?: string; subject?: string };

export const lessonViews = [
  { id: 'overview', title: 'Overview', sections: ['diagram', 'why-it-matters', 'core-concepts'] },
  { id: 'examples', title: 'Examples', sections: ['code-example', 'common-mistakes', 'cheat-sheet'] },
  { id: 'practice', title: 'Practice', sections: ['practice'] },
] as const;

export function lessonView(id: string) {
  return lessonViews.find(view => view.id === id || view.sections.some(section => section === id))?.id ?? 'overview';
}

export function headingId(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function lessonPath(lesson: Lesson) {
  return `/${lesson.id}`;
}

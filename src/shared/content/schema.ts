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
  sources: LessonSource[];
  related: string[];
  summary: string;
  headings: Heading[];
};

export type Group = { title: string; description: string; order: number };

export function headingId(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function lessonPath(lesson: Lesson) {
  return `/${lesson.id}`;
}

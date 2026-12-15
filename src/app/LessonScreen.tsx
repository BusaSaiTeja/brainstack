import { isValidElement, lazy, Suspense, useEffect, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { lessonPath, lessonView, lessonViews } from '../shared/content/schema';
import { Answer, CompareTable, DecisionDemo, FlowDiagram, ProtocolTrace, RenderDemo, StateQueueDemo } from '../shared/ui/LessonVisuals';
import { RenderCommitVisual } from '../shared/ui/ReactRenderCommitVisual';
import { InvoiceFormLab, InvoiceKeysLab, OptimisticInvoiceLab, ReviewDialogLab, RouteStateLab, WorkspaceSubscriptionLab } from '../shared/ui/ReactWorkshops';
import { getLesson, getSubject, getTopic } from './library';
import type { LibraryLesson } from './library';

function LessonSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const heading = id === 'diagram' ? 'See it in action' : title;
  return (
    <section className="lesson-section" id={id} data-view={lessonView(id)} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{heading}</h2>
      {children}
    </section>
  );
}

function CodeBlock({ children, ...props }: ComponentProps<'pre'>) {
  const [feedback, setFeedback] = useState('');
  const code = isValidElement<{ children?: ReactNode; className?: string }>(children) ? children.props : undefined;
  const language = code?.className?.replace('language-', '') ?? 'Code';

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(code?.children ?? ''));
      setFeedback('Copied');
    } catch {
      setFeedback('Select the code to copy it');
    }
  }

  return (
    <div className="code-example">
      <div className="code-toolbar"><span>{language}</span>{typeof code?.children === 'string' && (
        <button type="button" onClick={() => void copy()}>{feedback === 'Copied' ? 'Copied' : 'Copy code'}</button>
      )}</div>
      <pre {...props}>{children}</pre>
      <span className={feedback === 'Select the code to copy it' ? 'copy-feedback' : 'sr-only'} role="status">{feedback}</span>
    </div>
  );
}

const noteComponents = {
  LessonSection, pre: CodeBlock, Answer, CompareTable, DecisionDemo, FlowDiagram, ProtocolTrace, RenderCommitVisual, RenderDemo, StateQueueDemo,
  InvoiceFormLab, InvoiceKeysLab, OptimisticInvoiceLab, ReviewDialogLab, RouteStateLab, WorkspaceSubscriptionLab,
};

const archivedNotes = import.meta.glob<string>('/content/references/react/*.md', { query: '?raw', import: 'default' });
const FullLessonNotes = lazy(() => import('./FullLessonNotes'));

export function LessonPage({ lesson }: { lesson: LibraryLesson }) {
  const { pathname, hash } = useLocation();
  const tabId = hash.slice(1);
  const loadNotes = lesson.notionId ? archivedNotes[`/content/references/react/${lesson.notionId}.md`] : undefined;
  const showNotes = Boolean(loadNotes && (tabId === 'full-notes' || tabId.startsWith('full-note-')));
  const view = lessonView(tabId);
  const availableViews = lessonViews.filter(item => lesson.headings.some(heading => item.sections.some(id => id === heading.id)));
  const track = getTopic(`${lesson.domain}/${lesson.topic}`)?.lessons ?? [];
  const subject = getSubject(`${lesson.domain}/${lesson.topic}`);
  const position = track.indexOf(lesson);
  const previous = track[position - 1];
  const next = track[position + 1];
  const related = lesson.related.flatMap(id => getLesson(id) ?? []);
  const externalReferences = lesson.sources.filter(source => !/(^|\.)notion\.(com|so)$/i.test(new URL(source.url).hostname));

  useEffect(() => { document.title = `${lesson.title} · Brainstack`; }, [lesson.title]);
  useEffect(() => {
    if (!tabId || lessonViews.some(tab => tab.id === tabId)) return;
    document.getElementById(tabId)?.scrollIntoView();
  }, [tabId, lesson.id]);

  return (
    <main id="main-content" className="lesson-page page-width" tabIndex={-1}>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link to="/#subjects">Subjects</Link></li>
          {subject && <li><Link to={`/${subject.id}`}>{subject.info.title}</Link></li>}
          <li aria-current="page">{lesson.title}</li>
        </ol>
      </nav>
      <header className="lesson-hero" data-theme={subject?.info.icon}>
        <div>
          <p className="subject-category">{lesson.topicInfo.title}</p>
          <h1>{lesson.title}</h1>
          <p id="tldr">{lesson.summary.replaceAll('`', '')}</p>
        </div>
        <div className="lesson-position">
          <span>{lesson.level}</span>
          <strong>Lesson {position + 1} of {track.length}</strong>
        </div>
      </header>

      <nav className="lesson-tabs" aria-label="Lesson views">
        {availableViews.map(tab => (
          <Link key={tab.id} to={`${pathname}#${tab.id}`} preventScrollReset aria-current={!showNotes && view === tab.id ? 'location' : undefined}>{tab.title}</Link>
        ))}
        {loadNotes && <Link to={`${pathname}#full-notes`} preventScrollReset aria-current={showNotes ? 'location' : undefined}>Full notes</Link>}
      </nav>

      <div className="lesson-panels" data-active={view} hidden={showNotes}>
        <lesson.Note components={noteComponents} />
      </div>
      {showNotes && loadNotes && <Suspense fallback={<p role="status">Loading full notes…</p>}><FullLessonNotes load={loadNotes} /></Suspense>}

      {externalReferences.length > 0 && <details className="reference-drawer" id="further-reading">
        <summary>Further reading</summary>
        <ul className="sources">{externalReferences.map(source => (
          <li key={source.url}><details><summary>{source.title}</summary><p>{source.url}</p></details></li>
        ))}</ul>
      </details>}

      {related.length > 0 && (
        <nav className="related-lessons" aria-label="Related lessons">
          <h2>Related lessons</h2>
          <ul>{related.map(note => <li key={note.id}><Link to={lessonPath(note)}>{note.title}</Link></li>)}</ul>
        </nav>
      )}
      {(previous || next) && (
        <nav className="lesson-links" aria-label="Adjacent lessons">
          {previous && <Link to={lessonPath(previous)}><span>← Previous lesson</span><strong>{previous.title}</strong></Link>}
          {next && <Link className="next-lesson" to={lessonPath(next)}><span>Next lesson →</span><strong>{next.title}</strong></Link>}
        </nav>
      )}
    </main>
  );
}

import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router';
import { getLesson, lessons, searchLessons } from './library';
import type { LibraryLesson } from './library';
import { lessonPath } from '../shared/content/schema';
import { Answer, CompareTable, DecisionDemo, FlowDiagram, LessonHeading, ProtocolTrace, RenderDemo, StateQueueDemo } from '../shared/ui/LessonVisuals';

const noteComponents = { h2: LessonHeading, Answer, CompareTable, DecisionDemo, FlowDiagram, ProtocolTrace, RenderDemo, StateQueueDemo };

const domains = new Map<string, Map<string, LibraryLesson[]>>();
for (const lesson of lessons) {
  const topics = domains.get(lesson.domain) ?? new Map<string, LibraryLesson[]>();
  const notes = topics.get(lesson.topic) ?? [];
  notes.push(lesson);
  topics.set(lesson.topic, notes);
  domains.set(lesson.domain, topics);
}

function Search() {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const matches = query.trim() ? searchLessons(query.trim()) : [];

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
        setOpen(true);
      } else if (event.key === 'Escape' && input.current?.form?.contains(document.activeElement)) {
        event.preventDefault();
        input.current.focus();
        setOpen(false);
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  return (
    <form className="search" role="search" onSubmit={event => event.preventDefault()}
      onFocus={() => setOpen(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label htmlFor="search-notes">Search<span className="sr-only"> notes</span></label>
      <input ref={input} id="search-notes" type="search" value={query}
        onChange={event => { setQuery(event.target.value); setOpen(true); }} />
      <kbd aria-hidden="true">Ctrl / ⌘ K</kbd>
      {open && query.trim() && (
        <div className="search-results">
          {matches.length ? (
            <ul aria-label="Matching lessons">
              {matches.map(lesson => (
                <li key={lesson.id}>
                  <Link to={lessonPath(lesson)} onClick={() => { setQuery(''); setOpen(false); }}>
                    {lesson.title}<small>{lesson.topicInfo.title}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p role="status">No notes match “{query.trim()}”.</p>}
        </div>
      )}
    </form>
  );
}

function LibraryNav({ lesson, onNavigate }: { lesson?: LibraryLesson; onNavigate: () => void }) {
  return (
    <nav className="library-nav" id="library-nav" aria-label="Library">
      {Array.from(domains, ([domain, topics]) => {
        const first = topics.values().next().value?.[0];
        if (!first) return null;
        return (
          <details key={`${domain}-${lesson?.domain}`} open={domain === lesson?.domain}>
            <summary>{first.domainInfo.title}</summary>
            {Array.from(topics, ([topic, notes]) => (
              <section key={topic}>
                <h2><Link className="topic-link" to={`/${domain}/${topic}`} onClick={onNavigate}>{notes[0].topicInfo.title}</Link></h2>
                <ul>{notes.map(note => (
                  <li key={note.id}><NavLink to={lessonPath(note)} onClick={onNavigate}>{note.title}</NavLink></li>
                ))}</ul>
              </section>
            ))}
          </details>
        );
      })}
    </nav>
  );
}

function Contents({ lesson }: { lesson: LibraryLesson }) {
  const headings = [...lesson.headings, { id: 'further-reading', title: 'Further reading' }];
  const [active, setActive] = useState(lesson.headings[0].id);

  useEffect(() => {
    const ids = [...lesson.headings.map(heading => heading.id), 'further-reading'];
    let frame = 0;
    function update() {
      const visible = ids.findLast(id => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 138);
      setActive(visible ?? ids[0]);
    }
    function schedule() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [lesson]);

  return (
    <nav className="contents" aria-label="On this page">
      <h2>On this page</h2>
      <ul>{headings.map(({ id, title }) => (
        <li key={id}><a href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{title}</a></li>
      ))}</ul>
    </nav>
  );
}

function LessonPage({ lesson }: { lesson: LibraryLesson }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${lesson.title} · Brainstack`;
    const id = window.location.hash.slice(1);
    const target = id && document.getElementById(id);
    if (target) target.scrollIntoView();
    else {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
  }, [lesson]);

  const topicLessons = domains.get(lesson.domain)?.get(lesson.topic) ?? [];
  const current = topicLessons.indexOf(lesson);
  const previous = topicLessons[current - 1];
  const next = topicLessons[current + 1];
  const related = lesson.related.flatMap(id => getLesson(id) ?? []);

  return (
    <>
      <main id="lesson" className="reader" tabIndex={-1}>
        <article>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <ol><li>{lesson.domainInfo.title}</li><li><Link to={`/${lesson.domain}/${lesson.topic}`}>{lesson.topicInfo.title}</Link></li><li aria-current="page">{lesson.title}</li></ol>
          </nav>
          <header className="lesson-header">
            <h1 ref={heading} tabIndex={-1}>{lesson.title}</h1>
          </header>
          <div className="lesson-body">
            <lesson.Note components={noteComponents} />
            <h2 id="further-reading">Further reading</h2>
            <ul className="sources">{lesson.sources.map(source => (
              <li key={source.url}>
                <details>
                  <summary>{source.title}</summary>
                  <p>{source.url}</p>
                </details>
              </li>
            ))}</ul>
          </div>
          {related.length > 0 && (
            <nav className="related-lessons" aria-label="Related lessons">
              <h2>Related lessons</h2>
              <ul>{related.map(note => <li key={note.id}><Link to={lessonPath(note)}>{note.title}</Link></li>)}</ul>
            </nav>
          )}
          {(previous || next) && <nav aria-label="Adjacent lessons" className="lesson-links">
            {previous && <Link to={lessonPath(previous)}><span>← Previous</span><strong>{previous.title}</strong></Link>}
            {next && <Link to={lessonPath(next)}><span>Next →</span><strong>{next.title}</strong></Link>}
          </nav>}
        </article>
      </main>
      <Contents lesson={lesson} />
    </>
  );
}

function MissingLesson() {
  const first = lessons[0];
  return (
    <main id="lesson" className="reader" tabIndex={-1}>
      <h1>{first ? 'Lesson not found' : 'No published lessons'}</h1>
      {first && <Link to={lessonPath(first)}>Open {first.topicInfo.title} notes</Link>}
    </main>
  );
}

function TopicPage({ notes }: { notes: LibraryLesson[] }) {
  const first = notes[0];
  const title = first.topicInfo.title;
  useEffect(() => {
    document.title = `${title} · Brainstack`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <main id="lesson" className="reader topic-reader" tabIndex={-1}>
      <article>
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <ol><li>{first.domainInfo.title}</li><li aria-current="page">{title}</li></ol>
        </nav>
        <header className="lesson-header">
          <h1>{title}</h1>
          <p>{first.topicInfo.description}</p>
        </header>
        <ul className="topic-lessons" aria-label={`${title} lessons`}>
          {notes.map(note => (
            <li key={note.id}>
              <Link to={lessonPath(note)}>
                <strong>{note.title}</strong>
                <span>{note.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}

function TopicRoute() {
  const { domain, topic } = useParams();
  const notes = domains.get(domain ?? '')?.get(topic ?? '');
  return notes ? <TopicPage notes={notes} /> : <MissingLesson />;
}

function LessonRoute() {
  const { domain, topic, slug } = useParams();
  const lesson = getLesson(`${domain}/${topic}/${slug}`);
  return lesson ? <LessonPage lesson={lesson} key={lesson.id} /> : <MissingLesson />;
}

export function App() {
  const location = useLocation();
  const locationId = location.pathname.replace(/^\/|\/$/g, '');
  const [domain, topic] = locationId.split('/');
  const current = getLesson(locationId) ?? domains.get(domain)?.get(topic)?.[0] ?? lessons[0];
  const firstTopic = lessons[0] && domains.get(lessons[0].domain)?.get(lessons[0].topic);
  const [libraryOpen, setLibraryOpen] = useState(false);
  return (
    <>
      <a className="skip-link" href="#lesson">Skip to lesson</a>
      <header className="site-header">
        <Link className="wordmark" to="/"><span className="brand-icon" aria-hidden="true"><i /><i /><i /></span>Brainstack</Link>
        <Search />
      </header>
      <div className="site-layout">
        <aside className="sidebar" data-open={libraryOpen}>
          <button className="library-toggle" type="button" aria-expanded={libraryOpen} aria-controls="library-nav" onClick={() => setLibraryOpen(open => !open)}>
            Browse lessons
          </button>
          <LibraryNav lesson={current} onNavigate={() => setLibraryOpen(false)} />
        </aside>
        <Suspense fallback={<main id="lesson" className="reader" aria-busy="true"><p>Loading lesson…</p></main>}>
          <Routes>
            <Route index element={firstTopic ? <TopicPage notes={firstTopic} /> : <MissingLesson />} />
            <Route path="/:domain/:topic" element={<TopicRoute />} />
            <Route path="/:domain/:topic/:slug" element={<LessonRoute />} />
            <Route path="*" element={<MissingLesson />} />
          </Routes>
        </Suspense>
      </div>
    </>
  );
}

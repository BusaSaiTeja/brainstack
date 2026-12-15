import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { lessonPath } from '../shared/content/schema';
import { HomePage, SubjectPage } from './LibraryScreens';
import { LessonPage } from './LessonScreen';
import { getLesson, getSubject, searchLessons } from './library';

function Search() {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const matches = query.trim() ? searchLessons(query.trim()) : [];

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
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
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  function close() {
    setQuery('');
    setOpen(false);
  }

  return (
    <form className="search" role="search" onSubmit={event => {
      event.preventDefault();
      if (matches[0]) { navigate(lessonPath(matches[0])); close(); }
    }} onFocus={() => setOpen(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label htmlFor="search-notes" className="sr-only">Search lessons</label>
      <span className="search-icon" aria-hidden="true" />
      <input ref={input} id="search-notes" type="search" placeholder="Search lessons" value={query}
        onChange={event => { setQuery(event.target.value); setOpen(true); }} />
      <kbd aria-hidden="true">Ctrl / ⌘ K</kbd>
      {open && query.trim() && (
        <div className="search-results">
          {matches.length ? (
            <ul aria-label="Matching lessons">{matches.map(lesson => (
              <li key={lesson.id}><Link to={lessonPath(lesson)} onClick={close}>{lesson.title}<small>{lesson.topicInfo.title}</small></Link></li>
            ))}</ul>
          ) : <p role="status">No lessons match “{query.trim()}”.</p>}
        </div>
      )}
    </form>
  );
}

function MissingPage() {
  return (
    <main id="main-content" className="page-width empty-page" tabIndex={-1}>
      <h1>Page not found</h1>
      <Link className="primary-button" to="/#subjects">Browse subjects <span aria-hidden="true">→</span></Link>
    </main>
  );
}

function TopicRoute() {
  const { domain, topic } = useParams();
  const subject = getSubject(`${domain}/${topic}`);
  return subject ? <SubjectPage subject={subject} /> : <MissingPage />;
}

function LessonRoute() {
  const { domain, topic, slug } = useParams();
  const lesson = getLesson(`${domain}/${topic}/${slug}`);
  return lesson ? <LessonPage key={lesson.id} lesson={lesson} /> : <MissingPage />;
}

export function App() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash === '#subjects') document.getElementById('subjects')?.scrollIntoView();
    else if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-inner page-width">
          <Link className="wordmark" to="/" aria-label="Brainstack home"><span className="brand-icon" aria-hidden="true"><i /><i /><i /></span>Brainstack</Link>
          <nav aria-label="Main navigation"><Link to="/#subjects">Subjects</Link></nav>
          <Search />
        </div>
      </header>
      <Suspense fallback={<main id="main-content" className="page-width empty-page" aria-busy="true"><p>Loading lesson…</p></main>}>
        <Routes>
          <Route index element={<HomePage />} />
          <Route path="/:domain/:topic" element={<TopicRoute />} />
          <Route path="/:domain/:topic/:slug" element={<LessonRoute />} />
          <Route path="*" element={<MissingPage />} />
        </Routes>
      </Suspense>
    </>
  );
}

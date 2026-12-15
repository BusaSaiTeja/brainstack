import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import heroImage from '../assets/learning-hero.jpg';
import { lessonPath } from '../shared/content/schema';
import { subjects } from './library';
import type { Subject } from './library';

const categories = Array.from(new Map(subjects.map(subject => [subject.domain, subject.domainInfo.title])));

function SubjectArt({ icon }: { icon?: string }) {
  return (
    <div className="subject-art" data-art={icon ?? 'stack'} aria-hidden="true">
      <div className="subject-glyph"><i /><i /><i /><i /></div>
    </div>
  );
}

function SubjectCard({ subject }: { subject: Subject }) {
  return (
    <li>
      <Link className="subject-card" to={`/${subject.id}`}>
        <SubjectArt icon={subject.info.icon} />
        <div className="subject-card-copy">
          <p className="subject-category">{subject.domainInfo.title}</p>
          <h3>{subject.info.title}</h3>
          <p>{subject.info.description}</p>
          <div className="subject-card-footer"><span>{subject.lessonCount} {subject.lessonCount === 1 ? 'lesson' : 'lessons'}</span><span className="card-arrow" aria-hidden="true">↗</span></div>
        </div>
      </Link>
    </li>
  );
}

export function HomePage() {
  const [category, setCategory] = useState('all');
  const visible = subjects.filter(subject => category === 'all' || subject.domain === category);

  useEffect(() => { document.title = 'Brainstack · Learn by exploring'; }, []);

  return (
    <main id="main-content" className="home-page page-width" tabIndex={-1}>
      <section className="home-hero" aria-labelledby="home-title">
        <img className="home-art" src={heroImage} width={1448} height={1086} alt="" fetchPriority="high" />
        <div className="hero-copy">
          <h1 id="home-title">Build your <span>developer skills.</span></h1>
          <p>Pick a subject. See how it works. Try it for yourself.</p>
          <a href="#subjects" className="primary-button">Explore subjects <span aria-hidden="true">↓</span></a>
        </div>
      </section>

      <section className="catalog" id="subjects" aria-labelledby="subjects-title">
        <div className="catalog-heading">
          <h2 id="subjects-title">Explore subjects</h2>
          <div className="filters" role="group" aria-label="Filter subjects">
            {[['all', 'All subjects'], ...categories].map(([id, label]) => (
              <button type="button" key={id} onClick={() => setCategory(id)} aria-pressed={id === category}>{label}</button>
            ))}
          </div>
        </div>
        <ul className="subject-grid">{visible.map(subject => <SubjectCard key={subject.id} subject={subject} />)}</ul>
      </section>
    </main>
  );
}

export function SubjectPage({ subject }: { subject: Subject }) {
  const title = subject.info.title;

  useEffect(() => { document.title = `${title} · Brainstack`; }, [title]);

  return (
    <main id="main-content" className="subject-page page-width" tabIndex={-1}>
      <nav className="breadcrumbs" aria-label="Breadcrumb"><ol><li><Link to="/#subjects">Subjects</Link></li><li aria-current="page">{title}</li></ol></nav>
      <header className="subject-hero" data-theme={subject.info.icon}>
        <div>
          <p className="subject-category">{subject.domainInfo.title} <span aria-hidden="true">·</span> {subject.lessonCount} lessons</p>
          <h1>{title}</h1>
          <p>{subject.info.description}</p>
          <Link to={lessonPath(subject.lessons[0])} className="primary-button">Start learning <span aria-hidden="true">→</span></Link>
        </div>
        <SubjectArt icon={subject.info.icon} />
      </header>
      {subject.topics.map((topic, index) => (
        <section className="course-module" key={topic.id} aria-labelledby={`module-${index}`}>
          <div className="module-heading">
            <h2 id={`module-${index}`}>{index === 0 ? `${title} lessons` : topic.info.title}</h2>
            <span>{topic.lessons.length} {topic.lessons.length === 1 ? 'lesson' : 'lessons'}</span>
          </div>
          <ol className="lesson-grid">
            {topic.lessons.map((lesson, position) => (
              <li key={lesson.id}>
                <Link to={lessonPath(lesson)} className="lesson-card">
                  <span className="lesson-card-index" aria-hidden="true">{String(position + 1).padStart(2, '0')}</span>
                  <div className="lesson-card-copy"><h3>{lesson.title}</h3><p>{lesson.summary.replaceAll('`', '')}</p></div>
                  <span className="card-arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}

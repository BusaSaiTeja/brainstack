import { isValidElement, useEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link, useLocation } from 'react-router';

let renderer: Promise<typeof import('mermaid').default> | undefined;
let renderId = 0;

function diagramRenderer() {
  renderer ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, theme: 'neutral' });
    return mermaid;
  });
  return renderer;
}

function ArchiveDiagram({ source }: { source: string }) {
  const figure = useRef<HTMLElement>(null);
  const [requested, setRequested] = useState(false);
  const [image, setImage] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = figure.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setRequested(true);
        observer.disconnect();
      }
    }, { rootMargin: '150px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!requested) return;
    let current = true;
    let url: string | undefined;

    void diagramRenderer().then(async mermaid => {
      if (!current) return;
      const { svg } = await mermaid.render(`reference-diagram-${++renderId}`, source);
      if (!current) return;
      url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      setImage(url);
    }).catch(() => { if (current) setFailed(true); });

    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [requested, source]);

  return <figure className="archive-diagram" ref={figure}>
    {image ? <img src={image} alt="Diagram from the full notes. Expand Diagram description to read its structure." /> : failed ? (
      <p>The original diagram syntax is available below.</p>
    ) : <button type="button" onClick={() => setRequested(true)} disabled={requested}>{requested ? 'Rendering diagram…' : 'Show diagram'}</button>}
    <details><summary>Diagram description</summary><pre><code>{source}</code></pre></details>
  </figure>;
}

function ArchiveCode({ children, ...props }: ComponentProps<'pre'>) {
  const code = isValidElement<{ children?: ReactNode; className?: string }>(children) ? children.props : undefined;
  if (code?.className === 'language-mermaid' && typeof code.children === 'string') return <ArchiveDiagram source={code.children} />;
  return <pre {...props}>{children}</pre>;
}

function outline(markdown: string) {
  const items: { line: number; title: string; level: number }[] = [];
  let fence = '';
  for (const [index, line] of markdown.split('\n').entries()) {
    const marker = /^ {0,3}(`{3,}|~{3,})\s*(.*)$/.exec(line);
    if (!fence && marker) { fence = marker[1]; continue; }
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2]) fence = '';
      continue;
    }
    const heading = /^(#{1,2})\s+(.+)$/.exec(line);
    if (heading) items.push({ line: index + 1, level: heading[1].length, title: heading[2].replaceAll('`', '') });
  }
  return items;
}

const localNotePath = /^\/frontend\/react(?:-architecture)?\/\d{2}-[a-z0-9-]+(?:#full-notes)?$/;
const archiveComponents: Components = {
  h1: ({ node, children }) => <h2 id={`full-note-${node?.position?.start.line}`}>{children}</h2>,
  h2: ({ node, children }) => <h3 id={`full-note-${node?.position?.start.line}`}>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  table: ({ children }) => <div className="table-wrap"><table>{children}</table></div>,
  pre: ({ node: _node, ...props }) => <ArchiveCode {...props} />,
  a: ({ href, children }) => href && (localNotePath.test(href) || /^#full-note-\d+$/.test(href))
    ? <Link to={href}>{children}</Link>
    : <span>{children}</span>,
  img: ({ alt }) => <span>{alt}</span>,
};

export default function FullLessonNotes({ load }: { load: () => Promise<string> }) {
  const { hash } = useLocation();
  const [markdown, setMarkdown] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    void load().then(notes => { if (current) setMarkdown(notes); }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [load]);

  useEffect(() => {
    if (markdown && hash.startsWith('#full-note-')) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, markdown]);

  if (failed) return <p role="alert">The full notes could not load. Reload this lesson to retry.</p>;
  if (!markdown) return <p role="status">Loading full notes…</p>;

  const headings = outline(markdown);
  return <section className="lesson-section full-notes" aria-label="Full notes">
    {headings.length > 1 && <nav className="notes-outline" aria-label="Jump to a section">
      <h2>In these notes</h2>
      <ul>{headings.map(({ line, level, title }) => <li key={line} data-level={level}><Link to={`#full-note-${line}`}>{title}</Link></li>)}</ul>
    </nav>}
    <article className="archived-content" aria-label="Complete reference text">
      <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]} components={archiveComponents}>{markdown}</ReactMarkdown>
    </article>
  </section>;
}

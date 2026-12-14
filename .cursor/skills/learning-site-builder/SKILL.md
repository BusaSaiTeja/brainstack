---
name: learning-site-builder
description: Build and maintain a personal learning website (React, Node.js, backend, frontend, databases, UI/UX, system design) from Notion notes plus researched web content, with a strict content hierarchy so the site stays clean as it grows. Use when scaffolding the project, syncing Notion, adding a topic or lesson, enriching a lesson from the web, or reviewing the site for structure and clutter.
---

# Learning Site Builder

## Intent

This project is a personal knowledge website. It holds everything the owner learns (React, Node.js, backend principles, frontend principles, databases, UI/UX rules, system design, and more) in a clear, visual, easy-to-navigate form.

The most important requirement is **scalability without clutter**. Content will be added continuously for years. Every decision must keep the site tidy when there are 500 lessons, not just 5. If a choice is convenient now but creates mess later, do not make it.

## Core principles

1. **Content is data, code is shell.** Lessons live as files in `content/`. Components never contain lesson text. Adding a lesson must never require editing React code.
2. **Fixed hierarchy.** Domain > Topic > Lesson. No other nesting levels. If something does not fit, fix the taxonomy instead of adding a level.
3. **Everything generated from content.** Sidebar, breadcrumbs, routes, search index, prev/next links, topic pages and the home page are all built from content metadata. Never hand-edit navigation.
4. **One lesson template.** Every lesson has the same sections in the same order so the site feels consistent and readers know where to look.
5. **Visual first.** Prefer a diagram, table or small interactive over a paragraph whenever it explains better.
6. **Sources are tracked.** Every lesson records where its information came from.
7. **Small, boring, consistent.** Naming, folder layout and frontmatter follow the rules below with no exceptions.

## Default stack (change only with a stated reason)

- Vite + React + TypeScript
- React Router for routing
- MDX (or Markdown) for lessons, loaded at build time from `content/`
- Tailwind CSS with design tokens defined once (colors, type scale, spacing, radius, dark mode)
- Client-side search with a prebuilt index (MiniSearch or Fuse.js)
- Mermaid or inline SVG components for diagrams
- Deploy: GitHub Pages via GitHub Actions. Set the Vite `base` to the repo name and add an SPA 404 fallback (copy `index.html` to `404.html`) so deep links work.

## Folder structure

```
content/
  <domain>/                    e.g. frontend, backend, databases, system-design, ui-ux
    _domain.json               { title, description, icon, order }
    <topic>/                   e.g. react, nodejs, sql
      _topic.json              { title, description, order }
      <nn>-<lesson-slug>.mdx   e.g. 01-hooks-basics.mdx
scripts/
  sync-notion.ts               Notion -> content/ (see Notion sync)
  build-index.ts               generates nav tree, search index, related links
  validate-content.ts          frontmatter, link and structure checks
src/
  components/                  layout, nav, lesson blocks, diagram, callouts
  features/                    search, toc, progress, theme
  lib/                         content loader, nav tree helpers
  pages/                       Home, Domain, Topic, Lesson, Search, NotFound
  styles/                      tokens and global styles
```

Rules:
- Folder and file names are lowercase kebab-case. Lessons are prefixed with a two-digit order number.
- Max about 12 lessons per topic. When a topic grows past that, split it into two topics (for example `react-fundamentals` and `react-advanced`) instead of making longer lists.
- Max about 8 topics per domain before reviewing whether a new domain is needed.
- New domain = new folder with `_domain.json`. New topic = new folder with `_topic.json`. No code changes.
- Generated files go in `src/generated/` and are never edited by hand.

## Lesson frontmatter (required)

```yaml
---
title: "useEffect and the dependency array"
domain: frontend
topic: react
order: 4
level: beginner            # beginner | intermediate | advanced
tags: [hooks, side-effects]
status: published          # draft | published
updated: 2026-12-14
origin: notion             # notion | web | manual | mixed
sources:
  - title: "React docs: useEffect"
    url: "https://react.dev/reference/react/useEffect"
related: [frontend/react/03-useState-basics]
---
```

`validate-content` must fail the build if a required field is missing, a `related` link is broken, `domain`/`topic` do not match the folder, or two lessons in a topic share an `order`.

## Lesson template (same sections, same order)

1. **TL;DR**: 2 to 3 sentences.
2. **Why it matters**: where it is used in real projects.
3. **Core concepts**: short sections with headings; tables for comparisons.
4. **Diagram**: at least one visual per lesson where the idea has structure or flow.
5. **Code example**: small, runnable, commented.
6. **Common mistakes**: bullet list.
7. **Cheat sheet**: compact recap the reader can scan in 30 seconds.
8. **Practice**: 3 to 5 questions or a mini exercise.
9. **Further reading**: from `sources`, rendered automatically.

Skip a section only when it genuinely does not apply, and never reorder.

## Navigation and layout requirements

- Left sidebar: domains > topics > lessons, collapsible, current lesson highlighted, state remembered.
- Breadcrumbs on every page (Domain / Topic / Lesson).
- Right-hand table of contents generated from headings, with scroll-spy.
- Previous / next lesson links within a topic.
- Domain page lists its topics as cards; topic page lists lessons in order with level badges and a short summary.
- Global search (keyboard shortcut `/` or Ctrl/Cmd+K) over titles, headings, tags and body.
- Home page: domain cards, "recently updated", and a short "start here" path. All generated.
- Filter by tag and level on topic pages once a topic has more than 6 lessons.
- Fully responsive, keyboard accessible, readable in dark and light mode.

## Notion sync

The owner has a Notion MCP configured. Use it as the primary source of raw notes.

1. Use the Notion MCP tools to list and read the relevant pages or databases. Do not guess page IDs. Ask the owner which Notion root or database to treat as the source if it is not obvious.
2. Map Notion structure to the hierarchy: top-level group -> domain, sub-group -> topic, page -> lesson. If the Notion structure does not map cleanly, propose a mapping and ask before importing.
3. Convert each page to MDX in `content/`, adding complete frontmatter with `origin: notion` and the Notion page title and URL in `sources`.
4. Do not copy raw note dumps. Restructure into the lesson template. Keep the owner's own explanations and examples, and tidy them.
5. Make the sync idempotent: store the Notion page ID in frontmatter (`notionId`), update the matching file on re-run, never create duplicates, and never overwrite content marked `origin: manual` without asking.
6. Report what was added, updated and skipped.

## Web enrichment

When a lesson is thin, unclear or outdated, enrich it from the internet:

- Prefer official docs, specs and well-known engineering sources over blogs and SEO pages.
- Explain in original words. Do not copy passages from sources. Keep any quote short and attributed.
- Add every source used to `sources`. Change `origin` to `mixed`.
- Verify version-sensitive facts (APIs, framework versions) against current documentation before stating them.
- Add the new material to the right template section. Do not append loose paragraphs at the bottom.
- Where the owner's note and a source disagree, flag it in a comment for the owner instead of silently overwriting.

## Visuals

Use the diagram skills (diagram-design, architecture-diagram-generator, excalidraw-diagram-generator) or Mermaid for:
- request lifecycles, event loop, render cycles
- system design (load balancer, cache, queue, database replication)
- database schemas and index behavior
- before/after comparisons

Diagrams are components (`<Diagram />`) or SVG files in `src/assets/diagrams/`, named after the lesson. Keep one consistent visual style and palette taken from the design tokens.

## Design

- Apply the frontend-design skill: a deliberate aesthetic with distinctive typography, not default templates.
- Define all colors, fonts, spacing and radii as tokens once. Components use tokens only, never hard-coded values.
- Reading comfort first: line length around 65 to 75 characters, generous spacing, clear heading scale, accessible contrast.
- Use web-design-guidelines and react-best-practices when reviewing UI and component code.
- Reuse a small set of components (Callout, CodeBlock, Diagram, CompareTable, Quiz, Cheatsheet). Do not create a one-off component for a single lesson.

## Workflows

**Scaffold the project (first run):**
1. Create an empty Vite + React + TypeScript project, install the stack above.
2. Create the folder structure, design tokens, layout shell, content loader and the three scripts.
3. Add 1 sample domain, 1 topic and 2 lessons so navigation, search and templates are testable.
4. Set up the GitHub Actions deploy workflow.
5. Run the quality gates before reporting done.

**Add a lesson:** create the MDX file with complete frontmatter in the correct folder, follow the template, add a diagram, run validate and build. No code edits.

**Add a topic or domain:** create the folder and `_topic.json` / `_domain.json`. No code edits.

**Review the site (run monthly or when asked):** check topic sizes against the limits, find orphan lessons (no related links, no tags), find duplicate or overlapping lessons, find stale `updated` dates on version-sensitive topics, and propose splits or merges.

## Quality gates (all must pass)

- `validate-content` passes (frontmatter, links, order, folder match).
- Production build succeeds with no TypeScript or lint errors.
- No broken internal links; sidebar, breadcrumbs and search reflect new content automatically.
- Keyboard navigation and contrast checked; layout checked at mobile and desktop widths (webapp-testing with Playwright where available).
- Deep links work on the deployed base path.

## Do not

- Hard-code lesson text, navigation items or routes in components.
- Add a fourth level of hierarchy or a "misc" folder.
- Duplicate a concept across lessons; link with `related` instead.
- Hand-edit anything in `src/generated/`.
- Copy long passages from web sources.
- Change the lesson template, frontmatter schema or folder conventions without telling the owner why and getting approval.
- Import everything from Notion in one unreviewed pass. Show the mapping first.

## Definition of done

The owner can add a new lesson by dropping one correctly named MDX file in `content/` (or syncing from Notion), run one command, and see it appear in the sidebar, search, breadcrumbs and prev/next links with a consistent layout and at least one visual, and the deployed site still passes every quality gate.

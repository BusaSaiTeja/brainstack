# Brainstack

Brainstack is a personal learning site. It opens with the React notes and includes diagrams, interactive examples, practice questions, and source references.

The React collection covers the React parent page and all ten guides from Notion. Browse them under **React** and **React architecture**. Expand a source reference under **Further reading** to see its address without leaving the lesson.

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run dev
```

Run `npm run check` to validate lessons, lint, check types, and build. Run `npm run preview` to serve `dist/` locally.

The learning site organizes content as Domain > Topic > Lesson. Add notes as numbered MDX files under `content/`. See the [engineering wiki](llmwiki/index.md) for the conventions.

# Brainstack

Brainstack is a personal learning site. Choose React, Node.js, Authentication, or Model Context Protocol on the homepage. Each subject opens a lesson list with diagrams, examples, and practice.

The React subject includes the React parent page and all ten guides from Notion. Expand a reference under **Further reading** to see its source address inside the lesson.

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run dev
```

Run `npm run check` to validate lessons, lint, check types, and build. Run `npm run preview` to serve `dist/` locally.

The learning site organizes content as Domain > Topic > Lesson. Add notes as numbered MDX files under `content/`. See the [engineering wiki](llmwiki/index.md) for the conventions.

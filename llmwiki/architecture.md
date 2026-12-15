# Architecture

The repository contains one Vite browser app. [The React entry](../src/main.tsx) mounts the router and loads Tailwind. [The library screens](../src/app/LibraryScreens.tsx) render the subject homepage and individual subject pages. [The lesson screen](../src/app/LessonScreen.tsx) presents overview, examples, and practice views.

React Router takes its base path from Vite. The [content processor](../scripts/lesson-content.ts) validates lesson relationships and groups MDX sections for the reader. The [library](../src/app/library.ts) derives subjects, navigation, and search from metadata and loads lesson bodies on demand.

# Architecture

The repository contains one Vite browser app. [The HTML entry](../index.html) provides the root element. [The React entry](../src/main.tsx) mounts the router and loads Tailwind. [The app component](../src/app/App.tsx) renders the library and lesson reader.

React Router takes its base path from Vite. The [content processor](../scripts/lesson-content.ts) validates frontmatter and lesson relationships. The [library](../src/app/library.ts) derives navigation and search from metadata and loads lesson bodies on demand.

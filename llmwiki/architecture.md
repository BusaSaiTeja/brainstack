# Architecture

The repository contains one Vite browser app. [The HTML entry](../index.html) provides the root element. [The React entry](../src/main.tsx) mounts the router and loads Tailwind. [The app component](../src/app/App.tsx) renders an empty page.

React Router takes its base path from Vite. The learning site will derive pages and navigation from content metadata when the content loader is implemented.

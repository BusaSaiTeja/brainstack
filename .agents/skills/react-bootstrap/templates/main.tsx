// DESTINATION: src/main.tsx
//
// Parallel to flutter-bootstrap's main_<flavor>.dart entrypoints — except
// React needs only ONE, because the flavor arrives at runtime through
// window.__ENV__ rather than at build time. That is the whole reason one built
// image can serve dev, staging and prod without a rebuild.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { useAuthStore, wireAuthToHttpClient } from '@/shared/store/auth-store';
import '@/styles/tokens.css';

// Wire the HTTP layer's token port before the first render, so a query firing
// on mount already has auth attached.
//
// Authentication is unconfigured. The public home page needs no session.
// Replace this callback with the selected provider's refresh adapter before
// adding authenticated routes; a failed refresh currently ends the session.
// The callback receives an AbortSignal: pass it to the refresh request so
// sign-out cancels it. A result from an ended session is discarded.
wireAuthToHttpClient(() => Promise.resolve(null));

// Resolve the initial status without minting a demo identity or bearer token.
// A provider integration must replace this with its real session restoration.
useAuthStore.getState().markAnonymous();

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
);

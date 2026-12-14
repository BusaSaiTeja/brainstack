// DESTINATION: src/shared/store/auth-store.ts
//
// Client state only. The user's PROFILE is server state and belongs to a
// TanStack Query hook; what lives here is the session status the router needs
// synchronously to decide whether to render a protected route at all.
//
// The access token is deliberately NOT part of the store's state object: it
// is held by a TokenStore so that no middleware, devtools panel, or future
// `persist` call can serialize it to disk by accident. That is a structural
// guarantee rather than a rule someone has to remember.
//
// SESSION LIFECYCLE (rules/standards/identity.md ID-10, ID-11):
//   * Every sign-in, sign-out, and account switch starts a new identity generation.
//   * Sign-out aborts an outstanding refresh. A refresh that settles for an older
//     generation is discarded: it never installs a token after logout.
//   * Ending or switching a session runs the registered session-end cleanups
//     (src/app/providers.tsx clears the Query cache), so no user-scoped server
//     state survives into the next identity.
import { create } from 'zustand';
import { registerAuthTokenPort } from '@/shared/api/http-client';
import { createMemoryTokenStore } from '@/shared/storage/token-store';
import type { TokenStore } from '@/shared/storage/token-store';

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (user: AuthUser, accessToken: string) => void;
  signOut: () => void;
  markAnonymous: () => void;
}

const tokenStore: TokenStore = createMemoryTokenStore();
let generation = 0;
let refreshController: AbortController | null = null;
const sessionEndListeners = new Set<() => void>();

/** The current identity generation. Requests and refreshes compare against it. */
export function getSessionGeneration(): number {
  return generation;
}

/**
 * Registers cleanup for the end of a session (sign-out or account switch).
 * Returns an unsubscribe function. Use it for disposable user-scoped caches only;
 * durable unsent work needs its own retention policy, never silent disposal.
 */
export function onSessionEnd(listener: () => void): () => void {
  sessionEndListeners.add(listener);
  return () => {
    sessionEndListeners.delete(listener);
  };
}

function endSession(): void {
  generation += 1;
  refreshController?.abort();
  refreshController = null;
  tokenStore.clear();
  for (const listener of [...sessionEndListeners]) {
    try {
      listener();
    } catch (error) {
      // One failing cleanup must not stop the others or keep the old identity alive.
      console.error('Session cleanup failed', error);
    }
  }
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  // 'unknown' rather than 'anonymous' is what stops a protected route from
  // redirecting to /login during the first tick, before the refresh call that
  // restores a session has had a chance to answer.
  status: 'unknown',
  user: null,

  signIn: (user, accessToken) => {
    const previous = get().user;
    // A different account must not inherit the previous account's cached data.
    if (previous !== null && previous.id !== user.id) endSession();
    else generation += 1;
    tokenStore.setAccessToken(accessToken);
    set({ status: 'authenticated', user });
  },

  signOut: () => {
    endSession();
    set({ status: 'anonymous', user: null });
  },

  markAnonymous: () => {
    set({ status: 'anonymous', user: null });
  },
}));

// --- Selectors -------------------------------------------------------------
// Each selector returns ONE field. A selector returning a fresh object
// (`(s) => ({ user: s.user })`) allocates a new reference every call, defeats
// the store's reference-equality check, and re-renders the component on every
// unrelated state change.
export const useAuthStatus = (): AuthStatus => useAuthStore((s) => s.status);
export const useAuthUser = (): AuthUser | null => useAuthStore((s) => s.user);
export const useSignIn = (): AuthState['signIn'] => useAuthStore((s) => s.signIn);
export const useSignOut = (): AuthState['signOut'] => useAuthStore((s) => s.signOut);

/**
 * Connects the HTTP layer's AuthTokenPort to this store. Called once at
 * bootstrap.
 *
 * This direction matters: the store imports the api module, never the
 * reverse. If `shared/api` imported this store, the client would drag the
 * whole state layer into every test that touches an api service, and an
 * import cycle would form the moment the store needed to call an endpoint.
 *
 * `refresh` is left as a project-supplied callback because the refresh
 * endpoint's shape is backend-specific — there is no honest default. Pass the
 * AbortSignal to the refresh request so sign-out can cancel it.
 */
export function wireAuthToHttpClient(refresh: (signal: AbortSignal) => Promise<string | null>): void {
  registerAuthTokenPort({
    getAccessToken: () => tokenStore.getAccessToken(),
    getSessionGeneration,
    refresh: async () => {
      const started = generation;
      const controller = new AbortController();
      refreshController = controller;
      let token: string | null;
      try {
        token = await refresh(controller.signal);
      } finally {
        if (refreshController === controller) refreshController = null;
      }
      // Logout or an account switch happened during the flight: discard the result.
      if (generation !== started || controller.signal.aborted) return null;
      tokenStore.setAccessToken(token);
      return token;
    },
    onRefreshFailed: () => {
      if (useAuthStore.getState().status !== 'anonymous') useAuthStore.getState().signOut();
    },
  });
}

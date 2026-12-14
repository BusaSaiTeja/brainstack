// Proves session cleanup: no token installation after logout, and cleanup on logout and account switch.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthTokenPort } from '@/shared/api/auth-interceptor';
import { getSessionGeneration, onSessionEnd, useAuthStore, wireAuthToHttpClient } from './auth-store';

const captured = vi.hoisted(() => ({ port: null as AuthTokenPort | null }));

vi.mock('@/shared/api/http-client', () => ({
  registerAuthTokenPort: (port: AuthTokenPort) => {
    captured.port = port;
  },
}));

const alice = { id: 'u1', email: 'alice@example.invalid', displayName: 'Alice' };
const bob = { id: 'u2', email: 'bob@example.invalid', displayName: 'Bob' };

function port(): AuthTokenPort {
  if (!captured.port) throw new Error('auth port was not registered');
  return captured.port;
}

describe('auth-store session lifecycle', () => {
  beforeEach(() => {
    useAuthStore.getState().signOut();
  });

  it('discards a refresh that settles after logout and aborts its request', async () => {
    let finish: (token: string) => void = () => undefined;
    let refreshSignal: AbortSignal | undefined;
    wireAuthToHttpClient((signal) => {
      refreshSignal = signal;
      return new Promise<string>((resolve) => {
        finish = resolve;
      });
    });
    useAuthStore.getState().signIn(alice, 'token-1');

    const refreshing = port().refresh();
    useAuthStore.getState().signOut();
    finish('late-token');

    await expect(refreshing).resolves.toBeNull();
    expect(refreshSignal?.aborted).toBe(true);
    expect(port().getAccessToken()).toBeNull();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('installs a refreshed token while the session is unchanged', async () => {
    wireAuthToHttpClient(() => Promise.resolve('token-2'));
    useAuthStore.getState().signIn(alice, 'token-1');
    await expect(port().refresh()).resolves.toBe('token-2');
    expect(port().getAccessToken()).toBe('token-2');
  });

  it('runs session-end cleanup on logout and on an account switch, not on a same-user sign-in', () => {
    const cleanup = vi.fn();
    const unsubscribe = onSessionEnd(cleanup);
    useAuthStore.getState().signIn(alice, 'token-1');
    expect(cleanup).not.toHaveBeenCalled();
    useAuthStore.getState().signIn(alice, 'token-1b');
    expect(cleanup).not.toHaveBeenCalled();
    useAuthStore.getState().signIn(bob, 'token-2');
    expect(cleanup).toHaveBeenCalledTimes(1);
    useAuthStore.getState().signOut();
    expect(cleanup).toHaveBeenCalledTimes(2);
    unsubscribe();
    useAuthStore.getState().signOut();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('advances the identity generation on every sign-in and sign-out', () => {
    const start = getSessionGeneration();
    useAuthStore.getState().signIn(alice, 'token-1');
    useAuthStore.getState().signOut();
    expect(getSessionGeneration()).toBe(start + 2);
  });
});

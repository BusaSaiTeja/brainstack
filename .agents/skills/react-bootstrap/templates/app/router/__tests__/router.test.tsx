// Smoke checks for public entry pages and route access before child mounting.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '@/features/auth/components/LoginPage';
import { HomePage } from '@/features/home/components/HomePage';
import { useAuthStore } from '@/shared/store/auth-store';
import { RequireAccess } from '../RequireAccess';

describe('public entry pages', () => {
  it('renders the public home without a session', () => {
    useAuthStore.getState().markAnonymous();
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Ready for your first feature' })).toBeInTheDocument();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('shows unconfigured sign-in without creating an identity', () => {
    useAuthStore.getState().markAnonymous();
    render(<MemoryRouter initialEntries={['/login']}><LoginPage /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent('Authentication is not configured.');
    expect(screen.getByRole('link', { name: 'Return home' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(useAuthStore.getState().user).toBeNull();
  });
});

describe('RequireAccess', () => {
  it('does not mount a child when authority is unspecified', () => {
    const ProtectedPage = vi.fn(() => <h1>Protected page</h1>);
    render(<RequireAccess><ProtectedPage /></RequireAccess>);
    expect(ProtectedPage).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Protected page' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Access is unavailable for this page.');
  });

  it('mounts a child with explicit read access', () => {
    const ProtectedPage = vi.fn(() => <h1>Protected page</h1>);
    render(<RequireAccess accessType="V"><ProtectedPage /></RequireAccess>);
    expect(ProtectedPage).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Protected page' })).toBeInTheDocument();
  });
});

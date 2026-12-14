// DESTINATION: src/features/auth/components/LoginPage.tsx
// Explains the unconfigured authentication state without issuing fake tokens.
// Replace this page when a real identity provider and session adapter exist.
import { Link } from 'react-router';
import { AppRoutes } from '@/shared/navigation/routes';

export function LoginPage(): React.ReactElement {
  return (
    <section className="rounded-card border border-border bg-surface p-6" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title" className="text-xl font-semibold text-fg">Sign in</h1>
      <p className="mt-3 text-fg-muted" role="status">
        Authentication is not configured. Sign-in will be available after an identity provider is connected.
      </p>
      <Link to={AppRoutes.root} className="mt-4 inline-block text-fg underline">
        Return home
      </Link>
    </section>
  );
}

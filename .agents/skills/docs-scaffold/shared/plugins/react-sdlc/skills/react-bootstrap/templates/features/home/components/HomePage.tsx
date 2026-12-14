// DESTINATION: src/features/home/components/HomePage.tsx
// Public landing page for a new application. It requires no backend or identity
// provider and makes no claims about unfinished product capabilities.
export function HomePage(): React.ReactElement {
  return (
    <section className="rounded-card border border-border bg-surface p-6" aria-labelledby="home-title">
      <p className="text-sm text-fg-muted">Application foundation</p>
      <h1 id="home-title" className="mt-2 text-2xl font-semibold text-fg">Ready for your first feature</h1>
      <p className="mt-3 max-w-2xl text-fg-muted">
        This application starts with a public home page. Product features and sign-in become available as they are implemented.
      </p>
    </section>
  );
}

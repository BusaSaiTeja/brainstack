import { useRegisterSW } from 'virtual:pwa-register/react';

// A user approves activation after pending work is saved. Query data is never a durable outbox.
export function PwaUpdate(): React.ReactElement | null {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return <aside aria-label="Application update"><p>An update is ready. Save pending work before reloading.</p>
    <button type="button" onClick={() => { void updateServiceWorker(true); }}>Reload saved work</button>
    <button type="button" onClick={() => setNeedRefresh(false)}>Later</button></aside>;
}

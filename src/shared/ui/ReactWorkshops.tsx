import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';

const records = [
  { id: 'AP-1842', supplier: 'Brightline Supplies', draft: 'Waiting for purchase order' },
  { id: 'AP-1843', supplier: 'Northway Freight', draft: 'Confirm delivery receipt' },
];

function DraftRow({ invoice }: { invoice: (typeof records)[number] }) {
  const [draft, setDraft] = useState(invoice.draft);
  return <label className="workshop-field">
    <span><strong>{invoice.id}</strong> {invoice.supplier}</span>
    <input aria-label={`Draft for ${invoice.id}`} value={draft} maxLength={100} onChange={event => setDraft(event.target.value)} />
  </label>;
}

export function InvoiceKeysLab() {
  const [reversed, setReversed] = useState(false);
  const [version, setVersion] = useState(0);
  const invoices = reversed ? [...records].reverse() : records;

  return <section className="lab workshop" aria-label="Invoice row identity lab">
    <h3>Reorder invoice rows with unsaved drafts</h3>
    <p>Edit any draft, then reverse the order. The labels always follow the invoice. Observe what happens to the input state.</p>
    <div className="lab-actions">
      <button type="button" onClick={() => setReversed(value => !value)}>Reverse invoice order</button>
      <button className="button-quiet" type="button" onClick={() => { setReversed(false); setVersion(value => value + 1); }}>Reset drafts</button>
    </div>
    <div className="workshop-grid" key={version}>
      <fieldset className="workshop-panel"><legend>Stable invoice IDs</legend>
        {invoices.map(invoice => <DraftRow key={invoice.id} invoice={invoice} />)}
      </fieldset>
      <fieldset className="workshop-panel"><legend>Array index keys</legend>
        {invoices.map((invoice, index) => <DraftRow key={index} invoice={invoice} />)}
      </fieldset>
    </div>
    <div className="lab-status" role="status"><span key={String(reversed)}>First row is {invoices[0].id}. A stable key keeps each draft attached to its invoice.</span></div>
  </section>;
}

const workspaces = { accounts: 'Accounts Payable', audit: 'Audit' } as const;
type Workspace = keyof typeof workspaces;

export function WorkspaceSubscriptionLab() {
  const [workspace, setWorkspace] = useState<Workspace>('accounts');
  const [bus] = useState(() => new EventTarget());
  const [delivery, setDelivery] = useState<{ from: Workspace; delivered: boolean }>();
  const [counts, setCounts] = useState({ accounts: 0, audit: 0 });

  useEffect(() => {
    function receive() {
      setCounts(previous => ({ ...previous, [workspace]: previous[workspace] + 1 }));
    }
    bus.addEventListener(workspace, receive);
    return () => bus.removeEventListener(workspace, receive);
  }, [bus, workspace]);

  function publish(from: Workspace) {
    bus.dispatchEvent(new Event(from));
    setDelivery({ from, delivered: from === workspace });
  }

  return <section className="lab workshop" aria-label="Workspace subscription lab">
    <h3>Switch a live invoice feed</h3>
    <p>The demo publishes local events. Switch workspaces and send an event to both feeds to see which listener is active.</p>
    <div className="lab-actions" role="group" aria-label="Active workspace">
      {(['accounts', 'audit'] as const).map(id => <button key={id} type="button" aria-pressed={workspace === id} onClick={() => { setWorkspace(id); setDelivery(undefined); }}>{workspaces[id]}</button>)}
    </div>
    <div className="workshop-grid">
      {(['accounts', 'audit'] as const).map(id => <div className="workshop-panel" key={id} data-selected={workspace === id}>
        <strong>{workspaces[id]}</strong><p>{counts[id]} {counts[id] === 1 ? 'event received' : 'events received'}</p>
        <button className="workshop-button" type="button" onClick={() => publish(id)}>Publish to {workspaces[id]}</button>
      </div>)}
    </div>
    <div className="lab-status" role="status"><span key={`${workspace}-${delivery?.from}-${counts.accounts}-${counts.audit}`}>
      {delivery ? `${workspaces[delivery.from]} event ${delivery.delivered ? 'received by the active listener.' : 'ignored because its old listener was removed.'}` : `Subscribed to ${workspaces[workspace]}.`}
    </span></div>
  </section>;
}

const defaultQueue = '/invoices';
const filteredQueue = '/invoices?status=pending';
const reviewRoute = '/invoices/AP-1842';
const auditRoute = '/invoices/AP-1842?tab=audit';

export function RouteStateLab() {
  const [history, setHistory] = useState({ entries: [defaultQueue], index: 0 });
  const location = new URL(history.entries[history.index], 'https://brainstack.test');

  function visit(path: string, replace = false) {
    setHistory(previous => replace
      ? { ...previous, entries: previous.entries.map((entry, index) => index === previous.index ? path : entry) }
      : { index: previous.index + 1, entries: [...previous.entries.slice(0, previous.index + 1), path] });
  }

  return <section className="lab workshop" aria-label="Invoice route history lab">
    <h3>Inspect route state and browser history</h3>
    <p>The trace models a browser history stack. Push a filter or invoice, then replace the current entry and compare Back.</p>
    <div className="lab-actions">
      <button type="button" onClick={() => visit(filteredQueue)} disabled={history.entries[history.index] === filteredQueue}>Filter pending</button>
      <button type="button" onClick={() => visit(reviewRoute)} disabled={history.entries[history.index] === reviewRoute}>Open invoice</button>
      <button type="button" onClick={() => visit(auditRoute, true)} disabled={location.pathname !== reviewRoute || location.search !== ''}>Replace with audit tab</button>
      <button type="button" disabled={history.index === 0} onClick={() => setHistory(previous => ({ ...previous, index: previous.index - 1 }))}>Back</button>
      <button type="button" disabled={history.index === history.entries.length - 1} onClick={() => setHistory(previous => ({ ...previous, index: previous.index + 1 }))}>Forward</button>
      <button className="button-quiet" type="button" onClick={() => setHistory({ entries: [defaultQueue], index: 0 })}>Reset history</button>
    </div>
    <ol className="workshop-trace" aria-label="History entries">{history.entries.map((entry, index) => (
      <li key={index} aria-current={history.index === index ? 'step' : undefined}><code>{entry}</code></li>
    ))}</ol>
    <div className="lab-status" role="status"><span key={history.entries[history.index]}>Current path {location.pathname}. {location.search ? `Query ${location.search}.` : 'No query parameters.'}</span></div>
  </section>;
}

type RequestErrors = { amount?: string; costCenter?: string };
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

export function InvoiceFormLab() {
  const prefix = useId();
  const [errors, setErrors] = useState<RequestErrors>({});
  const [preview, setPreview] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);
  const teamRef = useRef<HTMLSelectElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = String(form.get('amount') ?? '').trim();
    const amount = Number(raw);
    const team = String(form.get('team') ?? '');
    const next: RequestErrors = {};

    if (!/^\d+(\.\d{1,2})?$/.test(raw) || amount <= 0 || amount > 100000) next.amount = 'Enter an amount from $0.01 to $100,000 with up to two decimals.';
    if (!next.amount && amount >= 5000 && !team) next.costCenter = 'Choose a cost center for invoices of $5,000 or more.';
    setErrors(next);
    setPreview('');
    if (next.amount) amountRef.current?.focus();
    else if (next.costCenter) teamRef.current?.focus();
    else setPreview(`Ready for review: ${currency.format(amount)}${team ? ` · ${team}` : ''}. This preview was not sent.`);
  }

  return <section className="lab workshop" aria-label="Invoice submission validation lab">
    <h3>Validate an invoice before review</h3>
    <p>Try $4,999.99, then $5,000. Larger invoices need a cost center in this practice workflow.</p>
    <form className="workshop-form" noValidate onSubmit={submit} onReset={() => { setErrors({}); setPreview(''); }}>
      <div className="workshop-grid">
        <label className="workshop-field"><strong>Invoice amount (USD)</strong>
          <input ref={amountRef} name="amount" inputMode="decimal" maxLength={12} defaultValue="5000" aria-invalid={Boolean(errors.amount)} aria-describedby={`${prefix}-amount`} />
          <span id={`${prefix}-amount`} className={errors.amount ? 'workshop-error' : ''}>{errors.amount ?? 'Enter a number without commas or a currency symbol.'}</span>
        </label>
        <label className="workshop-field"><strong>Cost center</strong>
          <select ref={teamRef} name="team" aria-invalid={Boolean(errors.costCenter)} aria-describedby={`${prefix}-team`}>
            <option value="">Select a cost center</option><option>Procurement</option><option>Facilities</option>
          </select>
          <span id={`${prefix}-team`} className={errors.costCenter ? 'workshop-error' : ''}>{errors.costCenter ?? 'Required at $5,000 or more.'}</span>
        </label>
      </div>
      <div className="lab-actions"><button type="submit">Validate invoice</button><button type="reset" className="button-quiet">Reset form</button></div>
    </form>
    <div className="lab-status" role="status"><span key={preview || Object.values(errors).join(' ')}>{preview || Object.values(errors).join(' ') || 'Waiting for validation.'}</span></div>
  </section>;
}

type MutationPhase = 'ready' | 'pending' | 'saved' | 'rolled-back';

export function OptimisticInvoiceLab() {
  const [phase, setPhase] = useState<MutationPhase>('ready');
  const status = phase === 'pending' || phase === 'saved' ? 'Approved' : 'Pending review';
  const outcomes: Record<MutationPhase, string> = {
    ready: 'The cache and simulated server agree on the pending status.',
    pending: 'The cache shows Approved immediately. The server response is still pending.',
    saved: 'The server accepted the approval. The optimistic label is now confirmed.',
    'rolled-back': 'The server rejected the approval. The cache restored the previous value.',
  };

  return <section className="lab workshop" aria-label="Optimistic invoice update lab">
    <h3>Approve an invoice optimistically</h3>
    <p>Update the cache first, then choose how a simulated server responds. The list and detail views read the same cache entry in this lab.</p>
    <div className="lab-actions">
      <button type="button" disabled={phase === 'pending' || phase === 'saved'} onClick={() => setPhase('pending')}>Approve in cache</button>
      <button type="button" disabled={phase !== 'pending'} onClick={() => setPhase('saved')}>Accept on server</button>
      <button type="button" disabled={phase !== 'pending'} onClick={() => setPhase('rolled-back')}>Reject on server</button>
      <button type="button" className="button-quiet" onClick={() => setPhase('ready')}>Reset approval</button>
    </div>
    <div className="workshop-grid" key={phase}>
      <div className="workshop-panel"><strong>Review queue</strong><p>AP-1842 · {status}</p></div>
      <div className="workshop-panel"><strong>Invoice details</strong><p>{status}{phase === 'pending' ? ' · awaiting server' : ''}</p></div>
      <div className="workshop-panel"><strong>Server record</strong><p>{phase === 'saved' ? 'Approved' : 'Pending review'}</p></div>
    </div>
    <div className="lab-status" role="status"><span key={phase}>{outcomes[phase]}</span></div>
  </section>;
}

export function ReviewDialogLab() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useId();
  const [decision, setDecision] = useState('No review decision yet.');

  return <section className="lab workshop" aria-label="Accessible invoice dialog lab">
    <h3>Review an invoice in a modal</h3>
    <p>Open the dialog with the keyboard, then use Escape or Cancel. Focus returns to the Review invoice button.</p>
    <div className="lab-actions"><button ref={trigger} type="button" onClick={() => dialog.current?.showModal()}>Review invoice</button></div>
    <dialog className="workshop-dialog" ref={dialog} aria-labelledby={title} onClose={() => trigger.current?.focus()}>
      <h3 id={title}>Review invoice AP-1842</h3>
      <p>Brightline Supplies · $5,000.00</p>
      <form className="lab-actions" method="dialog">
        <button value="cancel" onClick={() => setDecision('Review closed. The invoice is unchanged.')}>Cancel</button>
        <button value="reviewed" onClick={() => setDecision('Marked reviewed in this demo.')}>Mark reviewed</button>
      </form>
    </dialog>
    <div className="lab-status" role="status"><span key={decision}>{decision}</span></div>
  </section>;
}

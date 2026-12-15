import { useState } from 'react';
import type { ReactNode } from 'react';

type Step = { label: string; detail: string };

export function FlowDiagram({ label, steps, caption }: { label: string; steps: Step[]; caption: string }) {
  return (
    <figure className="flow">
      <ol aria-label={label} className="flow-steps">
        {steps.map(({ label: title, detail }) => (
          <li key={title}>
            <strong>{title}</strong>
            <span>{detail}</span>
          </li>
        ))}
      </ol>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function CompareTable({ label, headings, rows }: { label: string; headings: string[]; rows: string[][] }) {
  return (
    <div className="table-wrap" role="region" aria-label={label}>
      <table aria-label={label}>
        <thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first}><th scope="row">{first}</th>{rest.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Answer({ question, children }: { question: string; children: ReactNode }) {
  return <details className="answer"><summary>{question}</summary><div>{children}</div></details>;
}

type RenderOutcome = 'idle' | 'changed' | 'same';

export function RenderDemo() {
  const [preview, setPreview] = useState<{ approved: boolean; outcome: RenderOutcome; revision: number }>({ approved: false, outcome: 'idle', revision: 0 });

  function run(changed: boolean) {
    setPreview(previous => ({
      approved: changed || previous.approved,
      outcome: changed ? 'changed' : 'same',
      revision: previous.revision + 1,
    }));
  }

  const outcomes = {
    idle: 'Refresh the queue, then approve the invoice. Compare what happens to its status.',
    same: 'The refresh changes the summary. The rendered invoice status stays the same.',
    changed: 'The approval changes the rendered status. React commits the updated text.',
  };

  return (
    <section className="lab" aria-label="Render and commit experiment">
      <div className="lab-top">
        <div><h3>Invoice approval queue</h3><p>AP-1842 · Brightline Supplies</p></div>
        <div className="lab-value"><span>Rendered status</span><strong data-render-preview>{preview.approved ? 'Approved' : 'Pending review'}</strong></div>
      </div>
      <div className="lab-actions">
        <button type="button" onClick={() => run(true)} disabled={preview.approved}>Approve invoice</button>
        <button type="button" onClick={() => run(false)}>Refresh summary</button>
        <button className="button-quiet" type="button" onClick={() => setPreview({ approved: false, outcome: 'idle', revision: 0 })}>Reset</button>
      </div>
      <div className="lab-status" role="status" data-state={preview.outcome}>
        <span key={preview.revision}>{outcomes[preview.outcome]}</span>
      </div>
    </section>
  );
}

type QueueMode = 'idle' | 'replacement' | 'updater';

export function StateQueueDemo() {
  const openingCount = 12;
  const [count, setCount] = useState(openingCount);
  const [run, setRun] = useState<{ mode: QueueMode; revision: number; snapshot: number }>({ mode: 'idle', revision: 0, snapshot: openingCount });
  const labels = {
    idle: 'Three new invoices arrive in the same import batch.',
    replacement: `All three calls read ${run.snapshot} and queue the same replacement value. Two increments are lost.`,
    updater: `Each updater receives the pending count. All three invoices are included.`,
  };

  function choose(mode: QueueMode) {
    setRun(previous => ({ mode, revision: previous.revision + 1, snapshot: mode === 'idle' ? openingCount : count }));
    if (mode === 'idle') {
      setCount(openingCount);
      return;
    }
    for (let invoice = 0; invoice < 3; invoice++) {
      if (mode === 'replacement') setCount(count + 1);
      else setCount(pending => pending + 1);
    }
  }

  return (
    <section className="lab" aria-label="State update queue experiment">
      <div className="lab-top">
        <div><h3>Import three invoices</h3><p>Compare the queued operations against the count from the start of the click.</p></div>
        <div className="lab-value"><span>Invoices now in queue</span><strong data-queue-value>{count}</strong></div>
      </div>
      <div className="lab-actions">
        <button type="button" aria-pressed={run.mode === 'replacement'} onClick={() => choose('replacement')}>Queue replacements</button>
        <button type="button" aria-pressed={run.mode === 'updater'} onClick={() => choose('updater')}>Queue updaters</button>
        <button className="button-quiet" type="button" onClick={() => choose('idle')}>Reset</button>
      </div>
      <ol className="queue-steps" aria-label="Pending values after each update" key={run.revision}>
        {[1, 2, 3].map(invoice => (
          <li key={invoice} data-filled={run.mode !== 'idle'}>
            <span>{run.mode === 'idle' ? `Invoice ${invoice}` : run.mode === 'replacement' ? `Replace with ${run.snapshot + 1}` : 'pending => pending + 1'}</span>
            <strong>{run.mode === 'idle' ? '—' : run.snapshot + (run.mode === 'replacement' ? 1 : invoice)}</strong>
          </li>
        ))}
      </ol>
      <div className="lab-status" role="status" data-state={run.mode}>{labels[run.mode]}</div>
    </section>
  );
}

type Decision = { label: string; outcome: string; steps: Step[] };

export function DecisionDemo({ title, options }: { title: string; options: Decision[] }) {
  const [selected, select] = useState(0);
  const decision = options[selected];
  if (!decision) return null;

  return (
    <section className="lab decision-lab" aria-label={title}>
      <h3>{title}</h3>
      <div className="lab-actions" role="group" aria-label={title}>
        {options.map((option, index) => (
          <button key={option.label} type="button" aria-pressed={selected === index} onClick={() => select(index)}>{option.label}</button>
        ))}
      </div>
      <ol key={decision.label} className="flow-steps" aria-label={decision.label}>
        {decision.steps.map(step => <li key={step.label}><strong>{step.label}</strong><span>{step.detail}</span></li>)}
      </ol>
      <div className="lab-status" role="status"><span key={decision.label}>{decision.outcome}</span></div>
    </section>
  );
}

export function ProtocolTrace() {
  return <FlowDiagram label="MCP tool request phase" caption="Approval occurs at the host before the client sends the tool call. A sent request can return a result or an RPC error." steps={[
    { label: 'Propose', detail: 'Model selects a tool and arguments' },
    { label: 'Review', detail: 'Host allows or blocks the call' },
    { label: 'Send', detail: 'Client sends tools/call' },
    { label: 'Respond', detail: 'Server returns an outcome' },
  ]} />;
}

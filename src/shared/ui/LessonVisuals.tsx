import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { headingId } from '../content/schema';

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

export function LessonHeading({ children, ...props }: ComponentProps<'h2'>) {
  return <h2 {...props} id={typeof children === 'string' ? headingId(children) : props.id}>{children}</h2>;
}

type RenderOutcome = 'idle' | 'changed' | 'same';

export function RenderDemo() {
  const [preview, setPreview] = useState<{ count: number; outcome: RenderOutcome; revision: number }>({ count: 0, outcome: 'idle', revision: 0 });

  function run(changed: boolean) {
    setPreview(previous => ({
      count: previous.count + Number(changed),
      outcome: changed ? 'changed' : 'same',
      revision: previous.revision + 1,
    }));
  }

  const outcomes = {
    idle: 'Try both updates and compare the preview text.',
    same: 'The component rendered again. The count text stayed the same.',
    changed: 'The component rendered again. React updated the count text.',
  };

  return (
    <section className="lab" aria-label="Render and commit experiment">
      <div className="lab-top">
        <div><h3>Try a re-render</h3><p>Change the output, then re-render with the same output.</p></div>
        <div className="lab-value"><span>DOM preview</span><strong data-render-preview>Count {preview.count}</strong></div>
      </div>
      <div className="lab-actions">
        <button type="button" onClick={() => run(true)}>Change output</button>
        <button type="button" onClick={() => run(false)}>Keep same output</button>
        <button className="button-quiet" type="button" onClick={() => setPreview({ count: 0, outcome: 'idle', revision: 0 })}>Reset</button>
      </div>
      <div className="lab-status" role="status" data-state={preview.outcome}>
        <span key={preview.revision}>{outcomes[preview.outcome]}</span>
      </div>
    </section>
  );
}

type QueueMode = 'idle' | 'replacement' | 'updater';

export function StateQueueDemo() {
  const [run, setRun] = useState<{ mode: QueueMode; revision: number }>({ mode: 'idle', revision: 0 });
  const queues = { idle: [], replacement: [1, 1, 1], updater: [1, 2, 3] };
  const labels = {
    idle: 'Choose a queue to see how React calculates the next value.',
    replacement: 'Every call reads the same snapshot and queues a replacement with 1.',
    updater: 'Each updater receives the result of the previous update.',
  };
  const values = queues[run.mode];
  const method = run.mode === 'updater' ? 'n => n + 1' : 'Replace with 1';

  function choose(mode: QueueMode) {
    setRun(previous => ({ mode, revision: previous.revision + 1 }));
  }

  return (
    <section className="lab" aria-label="State update queue experiment">
      <div className="lab-top">
        <div><h3>Compare update queues</h3><p>Both runs start from the same state snapshot of 0.</p></div>
        <div className="lab-value"><span>Next render</span><strong data-queue-value>{values.at(-1) ?? 0}</strong></div>
      </div>
      <div className="lab-actions">
        <button type="button" aria-pressed={run.mode === 'replacement'} onClick={() => choose('replacement')}>Queue replacements</button>
        <button type="button" aria-pressed={run.mode === 'updater'} onClick={() => choose('updater')}>Queue updaters</button>
        <button className="button-quiet" type="button" onClick={() => choose('idle')}>Reset</button>
      </div>
      <ol className="queue-steps" aria-label="Pending values after each update" key={run.revision}>
        {[0, 1, 2].map((index) => (
          <li key={index} data-filled={values[index] !== undefined}>
            <span>{values[index] === undefined ? `Update ${index + 1}` : method}</span>
            <strong>{values[index] ?? '—'}</strong>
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

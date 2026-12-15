import { useEffect, useRef, useState } from 'react';

type PhaseIndex = 0 | 1 | 2 | 3;
type Scenario = 'idle' | 'refresh' | 'approve';

interface RunState {
  scenario: Scenario;
  phase: PhaseIndex;
  playing: boolean;
  strictMode: boolean;
  approved: boolean;
  summaryRev: number;
  renderCount: number;
  domPatches: number;
  paintCount: number;
  runId: number;
}

const PHASES = [
  {
    id: 'trigger',
    step: '01',
    title: 'Trigger',
    owner: 'Event / State',
    short: 'setState() queued',
  },
  {
    id: 'render',
    step: '02',
    title: 'Render',
    owner: 'React',
    short: 'Call components → JSX',
  },
  {
    id: 'commit',
    step: '03',
    title: 'Commit',
    owner: 'React',
    short: 'Patch changed DOM only',
  },
  {
    id: 'paint',
    step: '04',
    title: 'Paint',
    owner: 'Browser',
    short: 'Rasterize pixels',
  },
] as const;

const INITIAL_STATE: RunState = {
  scenario: 'idle',
  phase: 0,
  playing: false,
  strictMode: false,
  approved: false,
  summaryRev: 0,
  renderCount: 1,
  domPatches: 1,
  paintCount: 1,
  runId: 0,
};

export function RenderCommitVisual() {
  const [state, setState] = useState<RunState>(INITIAL_STATE);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!state.playing) return;
    if (state.phase >= 3) {
      timerRef.current = window.setTimeout(() => {
        setState(prev => ({ ...prev, playing: false }));
      }, 650);
      return () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stepDelay = prefersReduced ? 80 : 780;

    timerRef.current = window.setTimeout(() => {
      setState(prev => {
        const nextPhase = Math.min(3, prev.phase + 1) as PhaseIndex;
        const deltaRenders = nextPhase === 1 ? (prev.strictMode ? 2 : 1) : 0;
        const deltaDom = nextPhase === 2 ? 1 : 0;
        const deltaPaint = nextPhase === 3 ? 1 : 0;
        return {
          ...prev,
          phase: nextPhase,
          renderCount: prev.renderCount + deltaRenders,
          domPatches: prev.domPatches + deltaDom,
          paintCount: prev.paintCount + deltaPaint,
        };
      });
    }, stepDelay);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [state.playing, state.phase, state.runId]);

  function startScenario(kind: 'refresh' | 'approve') {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setState(prev => ({
      ...prev,
      scenario: kind,
      phase: 0,
      playing: true,
      approved: kind === 'approve' ? true : prev.approved,
      summaryRev: kind === 'refresh' ? prev.summaryRev + 1 : prev.summaryRev,
      runId: prev.runId + 1,
    }));
  }

  function jumpToPhase(phase: PhaseIndex) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setState(prev => ({
      ...prev,
      scenario: prev.scenario === 'idle' ? 'refresh' : prev.scenario,
      phase,
      playing: false,
    }));
  }

  function toggleStrictMode() {
    setState(prev => ({ ...prev, strictMode: !prev.strictMode }));
  }

  function reset() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setState(prev => ({ ...INITIAL_STATE, strictMode: prev.strictMode }));
  }

  const isRefresh = state.scenario === 'refresh';
  const isApprove = state.scenario === 'approve';
  const inRender = state.scenario !== 'idle' && state.phase >= 1;
  const inCommit = state.scenario !== 'idle' && state.phase >= 2;
  const inPaint = state.scenario !== 'idle' && state.phase >= 3;

  const summaryChanged = isRefresh;
  const statusChanged = isApprove;

  const statusText = state.approved ? 'Approved' : 'Pending review';

  const explanation = (() => {
    if (state.scenario === 'idle') {
      return 'Trigger "Refresh summary" or "Approve invoice" to animate how React separates component rendering from DOM mutations.';
    }
    if (state.phase === 0) {
      return isRefresh
        ? `Trigger: setSummaryRevision(${state.summaryRev}) queued on <InvoiceDashboard>. No component or DOM has changed yet.`
        : 'Trigger: setStatus("Approved") queued on <InvoiceDashboard>. React schedules a render pass.';
    }
    if (state.phase === 1) {
      const strictNote = state.strictMode
        ? ' Strict Mode invokes each render function twice in development to expose impure code.'
        : '';
      return isRefresh
        ? `Render: React calls <InvoiceDashboard>, <SummaryBar>, and <InvoiceRow> to compute new JSX. <InvoiceRow> runs even though its status stays "${statusText}".${strictNote}`
        : `Render: React recalculates JSX across the tree. <InvoiceRow> now returns "${statusText}" while <SummaryBar> stays at rev ${state.summaryRev}.${strictNote}`;
    }
    if (state.phase === 2) {
      return isRefresh
        ? `Commit: Reconciliation sees <SummaryBar> text changed (rev ${state.summaryRev}) and patches only that DOM node. <InvoiceRow> DOM is untouched (0 writes).`
        : 'Commit: Reconciliation diffs old vs. new JSX and updates only the <span class="status"> text node to "Approved". <SummaryBar> DOM is skipped.';
    }
    return isRefresh
      ? 'Paint: The browser repaints the updated summary revision. Even though <InvoiceRow> rendered in JS, its DOM node never mutated.'
      : 'Paint: The browser rasterizes the committed "Approved" badge on screen. One click produced one DOM write and one paint.';
  })();

  return (
    <section className="visual-lab" aria-label="Animated React render and commit visualizer">
      <div className="visual-lab-header">
        <div>
          <p className="visual-eyebrow">Interactive Lifecycle Animation · Lesson 01</p>
          <h3>Trace a State Update from Trigger to Browser Paint</h3>
        </div>
        <div className="visual-telemetry" aria-label="Update counters">
          <div className="visual-metric">
            <span>React Renders</span>
            <strong>{state.renderCount}</strong>
          </div>
          <div className="visual-metric">
            <span>DOM Patches</span>
            <strong>{state.domPatches}</strong>
          </div>
          <div className="visual-metric">
            <span>Browser Paints</span>
            <strong>{state.paintCount}</strong>
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="visual-controls">
        <button
          type="button"
          className="visual-btn visual-btn-primary"
          onClick={() => startScenario('refresh')}
        >
          Refresh summary (rev {state.summaryRev + 1})
        </button>
        <button
          type="button"
          className="visual-btn visual-btn-accent"
          onClick={() => startScenario('approve')}
          disabled={state.approved}
        >
          Approve invoice
        </button>
        <button
          type="button"
          className="visual-btn"
          aria-pressed={state.strictMode}
          onClick={toggleStrictMode}
        >
          Strict Mode: {state.strictMode ? 'ON (2× Render)' : 'OFF'}
        </button>
        <button type="button" className="visual-btn visual-btn-quiet" onClick={reset}>
          Reset
        </button>
      </div>

      {/* Phase Stepper Rail (Clickable for direct inspection + Animated SVG Signal) */}
      <div className="visual-rail-wrap">
        <div className="visual-phase-pills" role="group" aria-label="Inspect lifecycle phase">
          {PHASES.map((p, idx) => {
            const phaseIdx = idx as PhaseIndex;
            const isCurrent = state.scenario !== 'idle' && state.phase === phaseIdx;
            const isReached = state.scenario !== 'idle' && state.phase >= phaseIdx;
            return (
              <button
                key={p.id}
                type="button"
                className="visual-phase-pill"
                data-current={isCurrent}
                data-reached={isReached}
                aria-pressed={isCurrent}
                onClick={() => jumpToPhase(phaseIdx)}
              >
                <span className="visual-phase-num">{p.step}</span>
                <span>
                  <strong>{p.title}</strong>
                  <small>{p.owner}</small>
                </span>
              </button>
            );
          })}
        </div>

        {/* SVG Pipeline Rail with Bounded Geometry */}
        <svg
          viewBox="0 0 880 116"
          className="visual-svg"
          role="img"
          aria-label="Four-stage React update pipeline: Trigger, Render, Commit, Paint"
        >
          <defs>
            <marker
              id="rc-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
            <marker
              id="rc-arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--rail)" />
            </marker>
          </defs>

          {PHASES.map((p, idx) => {
            const boxX = 16 + idx * 224;
            const isActive = state.scenario !== 'idle' && state.phase === idx;
            const isDone = state.scenario !== 'idle' && state.phase > idx;
            const stroke = isActive ? 'var(--accent)' : isDone ? 'var(--node-ink)' : 'var(--line)';
            const fill = isActive
              ? 'var(--accent-bg)'
              : isDone
                ? 'var(--surface-raised)'
                : 'var(--surface)';

            return (
              <g key={p.id}>
                <rect
                  x={boxX}
                  y={22}
                  width={176}
                  height={72}
                  rx={10}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  className={isActive ? 'svg-node-active' : undefined}
                />
                <text
                  x={boxX + 88}
                  y={48}
                  textAnchor="middle"
                  fill={isActive ? 'var(--accent)' : 'var(--ink)'}
                  fontSize="14"
                  fontWeight="700"
                >
                  {p.step} · {p.title}
                </text>
                <text
                  x={boxX + 88}
                  y={68}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize="11.5"
                >
                  {p.short}
                </text>
                <text
                  x={boxX + 88}
                  y={85}
                  textAnchor="middle"
                  fill={idx === 3 ? 'var(--node-ink)' : 'var(--react-ink)'}
                  fontSize="10.5"
                  fontFamily="var(--font-code)"
                >
                  {p.owner}
                </text>

                {/* Connector to next node */}
                {idx < PHASES.length - 1 && (
                  <g>
                    <line
                      x1={boxX + 178}
                      y1={58}
                      x2={boxX + 220}
                      y2={58}
                      stroke={isDone || isActive ? 'var(--accent)' : 'var(--rail)'}
                      strokeWidth={isDone || isActive ? 2.2 : 1.5}
                      markerEnd={isDone || isActive ? 'url(#rc-arrow)' : 'url(#rc-arrow-muted)'}
                    />
                    {state.scenario !== 'idle' && state.phase === idx + 1 && (
                      <circle
                        key={`pkt-${state.runId}-${idx}`}
                        cx={boxX + 182}
                        cy={58}
                        r={4.5}
                        fill="var(--accent)"
                        className="svg-packet-travel"
                      />
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Dual Tree Comparison: React JSX Calculation vs Real Browser DOM */}
      <div className="visual-dual-wrap">
        <svg
          viewBox="0 0 880 250"
          className="visual-svg"
          role="img"
          aria-label="Comparison between React JSX render tree and real Browser DOM mutations"
        >
          {/* Left Panel Container: React Render Tree */}
          <rect
            x="10"
            y="10"
            width="380"
            height="230"
            rx="10"
            fill="var(--surface-raised)"
            stroke={inRender ? 'var(--accent)' : 'var(--line)'}
            strokeWidth={state.phase === 1 && state.scenario !== 'idle' ? 2.2 : 1.2}
          />
          <text x="26" y="34" fill="var(--react-ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            REACT RENDER TREE (IN-MEMORY JSX)
          </text>
          {state.strictMode && inRender && (
            <text x="374" y="34" textAnchor="end" fill="var(--auth-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-code)">
              2× Strict Mode
            </text>
          )}

          {/* Root Component Box */}
          <rect
            x="105"
            y="48"
            width="190"
            height="42"
            rx="7"
            fill={inRender ? 'var(--react-bg)' : 'var(--surface)'}
            stroke={inRender ? 'var(--accent)' : 'var(--line)'}
            strokeWidth="1.5"
          />
          <text x="200" y="68" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;InvoiceDashboard /&gt;
          </text>
          <text x="200" y="83" textAnchor="middle" fill="var(--muted)" fontSize="10.5">
            {inRender ? (state.strictMode ? 'Called 2× during Render' : 'Called during Render') : 'Idle'}
          </text>

          {/* Tree Branch Connectors (strictly between y=90 and y=132) */}
          <path d="M 200 90 L 200 110 L 105 110 L 105 132" fill="none" stroke="var(--rail)" strokeWidth="1.5" />
          <path d="M 200 110 L 295 110 L 295 132" fill="none" stroke="var(--rail)" strokeWidth="1.5" />

          {/* Child 1: SummaryBar */}
          <rect
            x="24"
            y="132"
            width="162"
            height="88"
            rx="7"
            fill={inRender ? 'var(--react-bg)' : 'var(--surface)'}
            stroke={inRender ? 'var(--accent)' : 'var(--line)'}
            strokeWidth={inRender && summaryChanged ? 2.2 : 1.5}
          />
          <text x="105" y="154" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;SummaryBar /&gt;
          </text>
          <text x="105" y="175" textAnchor="middle" fill="var(--muted)" fontSize="11.5" fontFamily="var(--font-code)">
            rev = {state.summaryRev}
          </text>
          <text
            x="105"
            y="202"
            textAnchor="middle"
            fill={inRender ? 'var(--react-ink)' : 'var(--muted)'}
            fontSize="10.5"
            fontWeight="700"
          >
            {inRender ? 'JS function ran' : 'Waiting'}
          </text>

          {/* Child 2: InvoiceRow */}
          <rect
            x="214"
            y="132"
            width="162"
            height="88"
            rx="7"
            fill={inRender ? 'var(--react-bg)' : 'var(--surface)'}
            stroke={inRender ? 'var(--accent)' : 'var(--line)'}
            strokeWidth={inRender && statusChanged ? 2.2 : 1.5}
          />
          <text x="295" y="154" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;InvoiceRow /&gt;
          </text>
          <text x="295" y="175" textAnchor="middle" fill="var(--muted)" fontSize="11.5" fontFamily="var(--font-code)">
            &quot;{statusText}&quot;
          </text>
          <text
            x="295"
            y="202"
            textAnchor="middle"
            fill={inRender ? 'var(--react-ink)' : 'var(--muted)'}
            fontSize="10.5"
            fontWeight="700"
          >
            {inRender ? 'JS function ran' : 'Waiting'}
          </text>

          {/* Center Diff Column (x=394 to x=486, completely clear of both panels) */}
          <text x="440" y="98" textAnchor="middle" fill="var(--muted)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-code)">
            RECONCILE
          </text>

          {/* Diff Badge 1 (Summary) */}
          <rect
            x="398"
            y="112"
            width="84"
            height="36"
            rx="6"
            fill={
              !inCommit
                ? 'var(--surface)'
                : summaryChanged
                  ? 'var(--auth-bg)'
                  : 'var(--node-bg)'
            }
            stroke={
              !inCommit
                ? 'var(--line)'
                : summaryChanged
                  ? 'var(--auth-ink)'
                  : 'var(--node-ink)'
            }
            strokeWidth="1.3"
          />
          <text
            x="440"
            y="128"
            textAnchor="middle"
            fill={!inCommit ? 'var(--muted)' : summaryChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-code)"
          >
            Summary
          </text>
          <text
            x="440"
            y="142"
            textAnchor="middle"
            fill={!inCommit ? 'var(--muted)' : summaryChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10"
            fontFamily="var(--font-code)"
          >
            {!inCommit ? 'pending' : summaryChanged ? '≠ PATCH' : '= SKIP'}
          </text>

          {/* Diff Badge 2 (Invoice Status) */}
          <rect
            x="398"
            y="164"
            width="84"
            height="36"
            rx="6"
            fill={
              !inCommit
                ? 'var(--surface)'
                : statusChanged
                  ? 'var(--auth-bg)'
                  : 'var(--node-bg)'
            }
            stroke={
              !inCommit
                ? 'var(--line)'
                : statusChanged
                  ? 'var(--auth-ink)'
                  : 'var(--node-ink)'
            }
            strokeWidth="1.3"
          />
          <text
            x="440"
            y="180"
            textAnchor="middle"
            fill={!inCommit ? 'var(--muted)' : statusChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-code)"
          >
            Status
          </text>
          <text
            x="440"
            y="194"
            textAnchor="middle"
            fill={!inCommit ? 'var(--muted)' : statusChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10"
            fontFamily="var(--font-code)"
          >
            {!inCommit ? 'pending' : statusChanged ? '≠ PATCH' : '= SKIP'}
          </text>

          {/* Right Panel Container: Real Browser DOM */}
          <rect
            x="490"
            y="10"
            width="380"
            height="230"
            rx="10"
            fill="var(--surface-raised)"
            stroke={inPaint ? 'var(--node-ink)' : inCommit ? 'var(--auth-ink)' : 'var(--line)'}
            strokeWidth={state.phase >= 2 && state.scenario !== 'idle' ? 2.2 : 1.2}
          />
          <text x="506" y="34" fill="var(--node-ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            BROWSER DOM (#root)
          </text>
          {inPaint && (
            <text x="854" y="34" textAnchor="end" fill="var(--node-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-code)">
              Painted
            </text>
          )}

          {/* DOM Root Node */}
          <rect
            x="585"
            y="48"
            width="190"
            height="42"
            rx="7"
            fill="var(--surface)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
          <text x="680" y="68" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;section&gt;
          </text>
          <text x="680" y="83" textAnchor="middle" fill="var(--muted)" fontSize="10.5">
            Reused DOM container
          </text>

          {/* DOM Branch Connectors */}
          <path d="M 680 90 L 680 110 L 585 110 L 585 132" fill="none" stroke="var(--rail)" strokeWidth="1.5" />
          <path d="M 680 110 L 775 110 L 775 132" fill="none" stroke="var(--rail)" strokeWidth="1.5" />

          {/* DOM Node 1: Summary text */}
          <rect
            key={`dom-sum-${state.summaryRev}-${inCommit}`}
            x="504"
            y="132"
            width="162"
            height="88"
            rx="7"
            fill={inCommit && summaryChanged ? 'var(--auth-bg)' : 'var(--surface)'}
            stroke={inCommit && summaryChanged ? 'var(--auth-ink)' : 'var(--line)'}
            strokeWidth={inCommit && summaryChanged ? 2.4 : 1.5}
            className={inCommit && summaryChanged ? 'svg-dom-patch' : undefined}
          />
          <text x="585" y="154" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;p&gt; Summary
          </text>
          <text x="585" y="175" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontFamily="var(--font-code)">
            Revision {state.summaryRev}
          </text>
          <text
            x="585"
            y="202"
            textAnchor="middle"
            fill={inCommit && summaryChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10.5"
            fontWeight="700"
          >
            {inCommit && summaryChanged ? 'Text node patched' : 'DOM untouched'}
          </text>

          {/* DOM Node 2: Invoice Status text */}
          <rect
            key={`dom-st-${statusText}-${inCommit}`}
            x="694"
            y="132"
            width="162"
            height="88"
            rx="7"
            fill={inCommit && statusChanged ? 'var(--auth-bg)' : 'var(--surface)'}
            stroke={inCommit && statusChanged ? 'var(--auth-ink)' : 'var(--line)'}
            strokeWidth={inCommit && statusChanged ? 2.4 : 1.5}
            className={inCommit && statusChanged ? 'svg-dom-patch' : undefined}
          />
          <text x="775" y="154" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-code)">
            &lt;span&gt; Status
          </text>
          <text x="775" y="175" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontFamily="var(--font-code)">
            {statusText}
          </text>
          <text
            x="775"
            y="202"
            textAnchor="middle"
            fill={inCommit && statusChanged ? 'var(--auth-ink)' : 'var(--node-ink)'}
            fontSize="10.5"
            fontWeight="700"
          >
            {inCommit && statusChanged ? 'Text node patched' : 'DOM untouched (0 writes)'}
          </text>
        </svg>
      </div>

      {/* Live Accessible Status Readout */}
      <div className="lab-status" role="status" aria-live="polite">
        <span key={`${state.scenario}-${state.phase}-${state.runId}`}>{explanation}</span>
      </div>
    </section>
  );
}

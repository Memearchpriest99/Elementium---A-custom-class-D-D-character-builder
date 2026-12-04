import { useEffect } from 'react';
import type { TierChoice, TierOption } from '../../core/imagegenTier';
import {
  DESKTOP_ONLY_MESSAGE,
  MODEL_CREDIT,
  MODEL_RESTRICTIONS,
  type FlowState,
} from './portraitFlow';
import { portraitFlow, usePortraitFlow } from './portraitGenerate';

const TITLES: Record<FlowState['phase'], string> = {
  closed: '',
  unsupported: 'Generate portrait',
  checking: 'Generate portrait',
  choose: 'Choose how to make the portrait',
  downloading: 'Downloading the portrait model',
  generating: 'Painting the portrait',
  preview: 'Your portrait',
  error: 'The portrait could not be made',
};

const tierName = (c: TierChoice) =>
  `${c.tier === 'fp16' ? 'full' : c.tier === 'int8' ? '8-bit' : '4-bit'} model on the ${c.device === 'gpu' ? 'graphics card' : 'processor'}`;

function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="portrait-progress">
      <progress value={value} max={1} aria-label={label} />
      <p aria-live="polite">{label}</p>
    </div>
  );
}

function Choose({ s }: { s: FlowState }) {
  const options = s.plan?.options ?? [];
  const current = s.choice;
  return (
    <>
      <p>
        This computer is not set up to run the portrait model at full speed. Pick how to make
        portraits (the choice is remembered and can be changed later).
      </p>
      {s.plan?.warnings.map((w) => (
        <p key={w} className="portrait-warning">
          {w}
        </p>
      ))}
      <div className="portrait-options">
        {options.map((o: TierOption) => (
          <button
            key={o.id}
            type="button"
            className={
              current && o.tier === current.tier && o.device === current.device ? 'primary' : ''
            }
            onClick={() => void portraitFlow.choose({ tier: o.tier, device: o.device })}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="portrait-note">
        The model is downloaded once (about 1 to 2 GB) if it is not on this computer yet.
      </p>
    </>
  );
}

function Body({ s }: { s: FlowState }) {
  switch (s.phase) {
    case 'unsupported':
      return <p>{s.error ?? DESKTOP_ONLY_MESSAGE}</p>;
    case 'checking':
      return <Progress value={0} label={s.detail} />;
    case 'choose':
      return <Choose s={s} />;
    case 'downloading':
      return (
        <>
          <p>The portrait model is downloaded once and kept on this computer.</p>
          <Progress value={s.progress} label={s.detail} />
        </>
      );
    case 'generating':
      return (
        <>
          {s.choice && <p className="portrait-note">Using the {tierName(s.choice)}.</p>}
          <Progress value={s.progress} label={s.detail} />
        </>
      );
    case 'preview':
      return s.image ? (
        <img className="portrait-preview" src={s.image} alt="The generated portrait" />
      ) : null;
    case 'error':
      return <p className="portrait-error">{s.error}</p>;
    default:
      return null;
  }
}

function Actions({ s }: { s: FlowState }) {
  const f = portraitFlow;
  switch (s.phase) {
    case 'preview':
      return (
        <>
          <button className="primary" autoFocus onClick={() => void f.useIt()}>
            Use it
          </button>
          <button onClick={() => void f.another()}>Generate another</button>
          <button onClick={f.discard}>Discard</button>
        </>
      );
    case 'error':
      return (
        <>
          <button className="primary" autoFocus onClick={() => void f.another()}>
            Try again
          </button>
          <button onClick={f.changeTier}>Change how it runs</button>
          <button onClick={f.close}>Close</button>
        </>
      );
    case 'unsupported':
      return (
        <button className="primary" autoFocus onClick={f.close}>
          Close
        </button>
      );
    default:
      return (
        <button autoFocus onClick={() => void f.cancel()} disabled={s.cancelling}>
          {s.cancelling ? 'Cancelling…' : 'Cancel'}
        </button>
      );
  }
}

/** The portrait dialog: thin, it draws the flow state (portraitFlow.ts) and forwards the buttons. */
export function PortraitDialog() {
  const s = usePortraitFlow();
  const open = s.phase !== 'closed';
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void portraitFlow.cancel();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);
  useEffect(() => {
    // dev harness for screenshots: #portrait=checking|choose|downloading|generating|preview|error|unsupported
    const m = import.meta.env.DEV ? /portrait=(\w+)/.exec(location.hash)?.[1] : undefined;
    if (m) portraitFlow.debugSet(DEBUG[m] ?? {});
  }, []);
  if (!open) return null;
  return (
    <div className="modal-backdrop">
      <div
        className="modal portrait-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="portrait-title"
      >
        <h2 id="portrait-title">{TITLES[s.phase]}</h2>
        <Body s={s} />
        <div className="modal-actions">
          <Actions s={s} />
        </div>
        <p className="portrait-credit">
          {MODEL_CREDIT} {MODEL_RESTRICTIONS}
        </p>
      </div>
    </div>
  );
}

const SAMPLE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a5a"/><stop offset="1" stop-color="#c9a24a"/></linearGradient></defs><rect width="512" height="640" fill="url(#g)"/><circle cx="256" cy="260" r="110" fill="#e8c9a0"/></svg>',
  );
const plan = {
  gpu: null,
  auto: null,
  options: [
    {
      id: 'cpu' as const,
      tier: 'fp16' as const,
      device: 'cpu' as const,
      label: 'Use the processor (about 2 minutes per portrait)',
    },
  ],
  recommended: { tier: 'fp16' as const, device: 'cpu' as const },
  warnings: ['No graphics card was detected (or detection failed); the processor will be used.'],
};
const choice = { tier: 'fp16' as const, device: 'cpu' as const };
const DEBUG: Record<string, Partial<FlowState>> = {
  unsupported: { phase: 'unsupported', error: DESKTOP_ONLY_MESSAGE },
  checking: { phase: 'checking', detail: 'Checking this computer' },
  choose: { phase: 'choose', plan, choice },
  downloading: {
    phase: 'downloading',
    progress: 0.42,
    detail: '830 of 1980 MB (file 2 of 5)',
    choice,
  },
  generating: { phase: 'generating', progress: 0.4, detail: 'Painting (step 8 of 20)', choice },
  preview: { phase: 'preview', image: SAMPLE },
  error: { phase: 'error', error: 'The portrait generator is not built in this copy of the app.' },
};

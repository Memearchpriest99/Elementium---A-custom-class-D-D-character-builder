import type { ReactNode } from 'react';
import { Keywords } from '../keywords';

/** A titled panel. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="scroll-frame play-card scroll-frame--wide">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** A collapsed entry: the title is the only visible line until it is opened. */
export function Detail({ title, text }: { title: string; text: string }) {
  return (
    <details className="play-detail">
      <summary>{title}</summary>
      <p>
        <Keywords text={text} />
      </p>
    </details>
  );
}

/** A label over a value, for the vitals strip and similar. */
export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="scroll-frame play-stat">
      <span className="play-stat-label">{label}</span>
      <b className="play-stat-value">{value}</b>
    </div>
  );
}

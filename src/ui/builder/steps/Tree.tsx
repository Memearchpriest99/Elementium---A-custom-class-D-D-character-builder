import { useState } from 'react';
import { pool, spentOf } from '../../../core/rules';
import { treeStateOf } from '../../../core/character/character';
import { useStore } from '../../../state/store';
import { classRuleId } from '../../../data/rulesText';
import { openNodeChoices } from '../../../core/character/nodeChoices';
import { NodePickField } from '../ChoicePickers';
import { Text, type P } from '../fields';
import { chakraLocked } from '../../ChakraLocked';
import { Help } from '../../Help';
import { Section } from '../Section';
import './Tree.css';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function TreeStep({ c, d, set }: P) {
  const levelUp = useStore((s) => s.levelUp);
  const resetChakra = useStore((s) => s.resetChakra);
  const [confirming, setConfirming] = useState(false);
  const locked = chakraLocked(c);
  const total = pool(treeStateOf(c));
  const left = total - spentOf(c.taken);
  const taken = c.taken.filter((id) => id !== 'start').length;
  const features = d.cls.features.filter((f) => f.level >= 2 && f.level <= c.level);
  return (
    <div className={locked ? 'chakra-step chakra-step-locked' : 'chakra-step'} inert={locked}>
      <section className={left > 0 ? 'chakra-glow' : undefined}>
        <h3 className="sub-heading">Points</h3>
        <p>
          <span
            className="jargon"
            title="The points you spend on the class' skill tree; you earn them as you level up."
          >
            Chakra
          </span>{' '}
          points: <b>{left}</b> unspent of {total}.
        </p>
        {left > 0 && (
          <p className="edit-mode">Edit mode: {plural(left, 'chakra point')} to assign</p>
        )}
      </section>
      {features.map((f, i) => (
        <Section
          key={f.name}
          kind="chakra-feature"
          heading={`${f.name} (level ${f.level})`}
          rule={classRuleId(f.name)}
          rules={f.text}
          // one line per feature; only the newest is open
          open={i === features.length - 1}
        >
          <Text>{f.text}</Text>
        </Section>
      ))}
      {openNodeChoices(c).map((n) => (
        <section key={n.nodeId} className="node-pick-box">
          <NodePickField node={n} c={c} set={set} d={d} />
        </section>
      ))}
      <div className="chakra-actions">
        <section>
          <h3 className="sub-heading">Level</h3>
          <button className="primary" onClick={levelUp} disabled={c.level >= 20}>
            Level up
          </button>
          <p className="hint">Level {c.level} of 20.</p>
        </section>
        <section>
          <h3 className="sub-heading">Reset</h3>
          {confirming ? (
            <div className="confirm-reset" role="alertdialog" aria-label="Confirm chakra reset">
              <p>Return {plural(taken, 'taken node')} to the pool? The start node stays.</p>
              <button
                className="danger"
                onClick={() => {
                  setConfirming(false);
                  resetChakra();
                }}
              >
                Yes, reset chakra
              </button>{' '}
              <button className="secondary" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="secondary"
              onClick={() => setConfirming(true)}
              disabled={taken === 0}
            >
              Reset chakra
            </button>
          )}
        </section>
      </div>
      <p className="hint">
        Click stars on the tree to spend points.{' '}
        <Help>
          Take 5 inner stars before leaving the inner band. Click a taken star again to remove it.
        </Help>
      </p>
    </div>
  );
}

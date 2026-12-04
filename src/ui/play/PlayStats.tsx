import { ABILITIES } from '../../data/schemas';
import type { Derived } from '../../core/character/derived';
import { fmtMod } from '../../core/character/pointBuy';
import { ABILITY_NAME, SKILLS } from '../../core/character/skills';
import type { NodePickSummary } from '../../core/character/nodeChoices';
import { Card } from './PlayParts';

/** Ability scores and modifiers, saving throws and skills. */
export function PlayStats({ x, picks = [] }: { x: Derived; picks?: NodePickSummary[] }) {
  return (
    <div className="play-grid">
      <Card title="Abilities">
        <div className="play-abilities">
          {ABILITIES.map((a) => (
            <div key={a} className="scroll-frame play-ability">
              <span className="play-ability-name">{ABILITY_NAME[a]}</span>
              <b className="play-ability-mod">{fmtMod(x.mods[a])}</b>
              <span className="play-ability-score">{x.scores[a]}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Saving throws">
        <ul className="play-list">
          {ABILITIES.map((a) => (
            <li key={a} className={x.saves[a].prof ? 'is-prof' : undefined}>
              <span className="play-dot" aria-hidden="true" />
              <span className="play-list-name">{ABILITY_NAME[a]}</span>
              <b>{fmtMod(x.saves[a].bonus)}</b>
              {x.saves[a].prof && <span className="sr-only"> (proficient)</span>}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Skills">
        <ul className="play-list play-skills">
          {SKILLS.map((s) => {
            const sk = x.skills[s.id];
            return (
              <li key={s.id} className={sk?.prof ? 'is-prof' : undefined}>
                <span className="play-dot" aria-hidden="true" />
                <span className="play-list-name">
                  {s.name} <small>{s.ability.toUpperCase()}</small>
                </span>
                <b>{sk ? fmtMod(sk.bonus) : '+0'}</b>
                {sk?.prof && <span className="sr-only"> (proficient)</span>}
              </li>
            );
          })}
        </ul>
      </Card>
      {picks.length > 0 && (
        <Card title="Chakra picks">
          <ul className="play-list">
            {picks.map((p) => (
              <li key={p.nodeId}>
                <span className="play-list-name">{p.text}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

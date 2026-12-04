import { useMemo } from 'react';
import { finalScores } from '../../../core/character/derived';
import {
  abilityMod,
  adjust,
  canLower,
  canRaise,
  costOf,
  fmtMod,
  POINT_BUY_BUDGET,
  pointsLeft,
} from '../../../core/character/pointBuy';
import { implementationFor } from '../../../core/character/calling';
import { ABILITY_NAME } from '../../../core/character/skills';
import { ABILITIES } from '../../../data/schemas';
import { type P } from '../fields';
import { Help } from '../../Help';

export function Stats({ c, set, d }: P) {
  const bonus = useMemo(() => finalScores(c, d), [c, d]);
  const left = pointsLeft(c.baseScores);
  return (
    <>
      <p className={`stats-gap-below${left < 0 ? ' bad' : ''}`}>
        Points left: <b>{left}</b> / {POINT_BUY_BUDGET}
      </p>
      <table className="stats">
        <thead>
          <tr>
            <th></th>
            <th className="num">Base</th>
            <th></th>
            <th className="num">Cost</th>
            <th className="num">Final</th>
            <th className="num">Mod</th>
          </tr>
        </thead>
        <tbody>
          {ABILITIES.map((a) => (
            <tr
              key={a}
              className={a === implementationFor(c.calling).mainAbility(c, d.cls) ? 'main' : ''}
            >
              <td>{ABILITY_NAME[a]}</td>
              <td className="num">{c.baseScores[a]}</td>
              <td>
                <button
                  disabled={!canLower(c.baseScores, a)}
                  onClick={() => set((x) => ({ ...x, baseScores: adjust(x.baseScores, a, -1) }))}
                >
                  −
                </button>
                <button
                  disabled={!canRaise(c.baseScores, a)}
                  onClick={() => set((x) => ({ ...x, baseScores: adjust(x.baseScores, a, 1) }))}
                >
                  +
                </button>
              </td>
              <td className="num">{costOf(c.baseScores[a])}</td>
              <td className="num">
                <b>{bonus[a]}</b>
              </td>
              <td className="num">{fmtMod(abilityMod(bonus[a]))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="text stats-gap-above">
        Final includes racial bonuses and ability score improvements.{' '}
        <Help>Your main ability (highlighted) is set by your main element.</Help>
      </div>
    </>
  );
}

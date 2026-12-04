import { useMemo } from 'react';
import type { Character } from '../core/character/character';
import type { GameData } from '../core/character/derived';
import { RADAR_BAND, radarStatus, type RadarAxis } from '../core/radar';
import { AXES6, AXIS6_LABEL, profileOf } from '../sim/v2/elementium/profile';
import { Help } from './Help';
import { Radar } from './Radar';

/** The character's six-axis role profile (damage, survivability, support, control, mobility, utility) against the baseline. */
export function RoleProfile({
  c,
  d,
  compact = false,
}: {
  c: Character;
  d: GameData;
  compact?: boolean;
}) {
  // profileOf compiles the character into a build and scores it; it runs in a few milliseconds, so recompute on every change
  const profile = useMemo(() => profileOf(c, d), [c, d]);
  const axes: RadarAxis[] = AXES6.map((a) => ({
    id: a,
    label: AXIS6_LABEL[a],
    ratio: profile.ratios[a],
  }));
  const off = axes.filter((a) => radarStatus(a.ratio) !== 'ok');
  const caption = `Each axis is your score divided by the mean of one build per subclass of every 5e class at your level. Dashed ring = 1.00, shaded band = ${RADAR_BAND.lo}-${RADAR_BAND.hi}.`;
  return (
    <div className={`role-profile${compact ? ' compact' : ''}`}>
      <Radar
        axes={axes}
        title={`Role profile, level ${profile.level}`}
        caption={caption}
        showCaption={!compact}
      />
      {compact && (
        <div className="radar-note">
          Role profile <Help>{caption}</Help>
        </div>
      )}
      {!compact && (
        <table className="radar-table">
          <thead>
            <tr>
              <th>Axis</th>
              <th>Score</th>
              <th>Baseline</th>
              <th>Ratio</th>
            </tr>
          </thead>
          <tbody>
            {AXES6.map((a) => (
              <tr key={a} className={radarStatus(profile.ratios[a])}>
                <td>{AXIS6_LABEL[a]}</td>
                <td>{profile.scores[a].toFixed(1)}</td>
                <td>{profile.baseline[a].toFixed(1)}</td>
                <td>{profile.ratios[a].toFixed(2)}×</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {off.length > 0 && !compact && (
        <p className="radar-note">
          Outside the band: {off.map((a) => a.label).join(', ')}. That is a trade-off of your
          choices, not an error.
        </p>
      )}
    </div>
  );
}

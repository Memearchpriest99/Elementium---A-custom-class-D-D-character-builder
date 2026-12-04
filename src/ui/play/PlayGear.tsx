import type { Character } from '../../core/character/character';
import { lookup, takenFeats, type Derived, type GameData } from '../../core/character/derived';
import { equipmentLabels } from '../../core/character/equipment';
import { knownLanguages, languageName } from '../../core/character/languages';
import { Card, Detail } from './PlayParts';

/** Languages and other proficiencies, equipment, feats and racial or background traits. */
export function PlayGear({ c, d, x }: { c: Character; d: GameData; x: Derived }) {
  const race = lookup.race(d, c.raceId);
  const bg = lookup.background(d, c.backgroundId);
  const langs = knownLanguages(c, race, bg).map(languageName);
  const equipment = equipmentLabels(c, d);
  const feats = takenFeats(c, d);
  const traits = [
    ...(race?.traits ?? []).map((t) => ({
      key: `race-${t.name}`,
      title: t.name,
      text: t.text,
      from: race?.name ?? '',
    })),
    ...(bg?.feature
      ? [
          {
            key: `bg-${bg.feature.name}`,
            title: bg.feature.name,
            text: bg.feature.text,
            from: bg.name,
          },
        ]
      : []),
  ];

  return (
    <div className="play-grid">
      <Card title="Languages and proficiencies">
        <dl className="play-kv">
          <dt>Languages</dt>
          <dd>{langs.join(', ') || 'None'}</dd>
          <dt>Armor</dt>
          <dd>{x.armor.join(', ') || 'None'}</dd>
          <dt>Weapons</dt>
          <dd>{x.weapons.join(', ') || 'None'}</dd>
        </dl>
      </Card>
      <Card title="Equipment">
        {equipment.length ? (
          <ul className="play-list-plain">
            {equipment.map((e, i) => (
              <li key={`${e}-${i}`}>{e}</li>
            ))}
          </ul>
        ) : (
          <p className="play-muted">Nothing chosen yet.</p>
        )}
        {bg?.equipment && (
          <p className="play-muted">
            From {bg.name}: {bg.equipment}
          </p>
        )}
      </Card>
      <Card title="Feats">
        {feats.length ? (
          feats.map(({ feat }, i) => (
            <Detail key={`${feat.id}-${i}`} title={feat.name} text={feat.text} />
          ))
        ) : (
          <p className="play-muted">No feats yet.</p>
        )}
      </Card>
      <Card title="Racial and background traits">
        {traits.length ? (
          traits.map((t) => <Detail key={t.key} title={`${t.title} (${t.from})`} text={t.text} />)
        ) : (
          <p className="play-muted">None.</p>
        )}
      </Card>
    </div>
  );
}

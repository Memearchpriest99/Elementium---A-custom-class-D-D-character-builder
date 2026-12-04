import { pool, spentOf } from '../../core/rules';
import { treeStateOf, type Character } from '../../core/character/character';
import { callingEntries } from '../../core/character/features';
import type { Derived, GameData } from '../../core/character/derived';
import { Card, Detail } from './PlayParts';
import type { Update } from './PlayScreen';

/** Chi tracking, chakra points and the taken stars, class features and Calling features. */
export function PlayChakra({
  c,
  d,
  x,
  update,
}: {
  c: Character;
  d: GameData;
  x: Derived;
  update: Update;
}) {
  const total = pool(treeStateOf(c));
  const left = total - spentOf(c.taken);
  const stars = c.taken.filter((id) => id !== 'start');
  const features = d.cls.features.filter((f) => f.level <= c.level);
  const calling = callingEntries(c, d);

  return (
    <div className="play-grid">
      <Card title="Chi">
        <p className="play-big">
          <b>{x.chi.current}</b> / {x.chi.max} chi
        </p>
        <div className="play-row">
          <button
            type="button"
            disabled={x.chi.current <= 0}
            onClick={() => update((ch) => ({ ...ch, chiCurrent: Math.max(0, x.chi.current - 1) }))}
          >
            Spend 1
          </button>
          <button
            type="button"
            disabled={x.chi.current >= x.chi.max}
            onClick={() =>
              update((ch) => ({ ...ch, chiCurrent: Math.min(x.chi.max, x.chi.current + 1) }))
            }
          >
            Regain 1
          </button>
          <button
            type="button"
            title="Once per day: raise chi to half of your maximum"
            disabled={x.chi.shortRestUsed || x.chi.current >= x.chi.shortRestFloor}
            onClick={() =>
              update((ch) => ({
                ...ch,
                chiCurrent: Math.max(x.chi.current, x.chi.shortRestFloor),
                shortRestUsed: true,
              }))
            }
          >
            Short rest
          </button>
          <button
            type="button"
            title="Restores chi and hit points to full and clears temporary hit points"
            onClick={() =>
              update((ch) => ({
                ...ch,
                chiCurrent: null,
                shortRestUsed: false,
                currentHp: null,
                tempHp: 0,
              }))
            }
          >
            Long rest
          </button>
        </div>
        {x.chi.shortRestUsed && <p className="play-muted">Short rest already used today.</p>}
      </Card>
      <Card title="Chakra points">
        <p>
          <b>{left}</b> unspent of {total}. {stars.length} star{stars.length === 1 ? '' : 's'}{' '}
          taken. Spend them in the builder&apos;s Chakra step.
        </p>
        {stars.map((id) => (
          <Detail key={id} title={d.abilities[id]?.name ?? id} text={d.abilities[id]?.text ?? ''} />
        ))}
      </Card>
      <Card title="Class features">
        {features.map((f) => (
          <Detail key={f.name} title={`${f.name} (level ${f.level})`} text={f.text} />
        ))}
      </Card>
      <Card title="Calling">
        {calling.length ? (
          calling.map((e) => <Detail key={e.heading} title={e.heading} text={e.text} />)
        ) : (
          <p className="play-muted">No Calling features yet.</p>
        )}
      </Card>
    </div>
  );
}

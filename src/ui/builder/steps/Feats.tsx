import { finalScores, lookup, scoresBeforeAsi, takenFeats } from '../../../core/character/derived';
import {
  asiSlotLevels,
  chooseSlots,
  featEligibility,
  featSlots,
} from '../../../core/character/feats';
import { ABILITIES, type Ability, type Feat } from '../../../data/schemas';
import { Field, Select, Text, AbilityPicks, inSources, type P } from '../fields';
import { Help } from '../../Help';
import { Section } from '../Section';
import './Feats.css';

/** An ASI's or feat's picks are interchangeable, so empty slots are dropped rather than stored. */
const picked = (picks: (Ability | null)[]) => picks.filter((a): a is Ability => a !== null);

export function FeatChooser({
  slotKey,
  pick,
  onPick,
  p,
}: {
  slotKey: string;
  pick: { featId: string | null; abilityPicks: Ability[] } | undefined;
  onPick: (v: { featId: string | null; abilityPicks: Ability[] }) => void;
  p: P;
}) {
  const { c, d, sources } = p;
  const race = lookup.race(d, c.raceId);
  const scores = finalScores(c, d, slotKey);
  const names = takenFeats(c, d).map((t) => t.feat.name);
  const feat: Feat | undefined = lookup.feat(d, pick?.featId ?? null);
  const elig = (f: Feat) =>
    featEligibility(f, {
      scores,
      race,
      level: c.level,
      cls: d.cls,
      character: c,
      takenFeatNames: names,
    });
  const slots = chooseSlots(feat?.abilityOptions[0]);
  return (
    <>
      <Select<string>
        value={pick?.featId ?? ''}
        placeholder="Choose a feat…"
        options={d.feats
          .filter((f) => inSources(f.source, sources) || f.id === pick?.featId)
          .map((f) => {
            const e = elig(f),
              taken = names.includes(f.name) && f.id !== pick?.featId;
            return {
              value: f.id,
              label: `${f.name} (${f.source})${!e.ok ? ` - needs ${e.reasons.join(', ')}` : taken ? ' - taken' : ''}`,
              disabled: !e.ok || taken,
            };
          })}
        onChange={(v) => onPick({ featId: v || null, abilityPicks: [] })}
      />
      {feat && (
        <>
          {slots.map((g, gi) => (
            <Field
              key={gi}
              label={`Increase ${g.count} abilit${g.count > 1 ? 'ies' : 'y'} by ${g.amount}`}
            >
              <AbilityPicks
                from={g.from}
                count={g.count}
                picks={pick?.abilityPicks ?? []}
                onChange={(a) => onPick({ featId: feat.id, abilityPicks: picked(a) })}
              />
            </Field>
          ))}
          {elig(feat).manual.length > 0 && (
            <p className="note">Confirm yourself: {elig(feat).manual.join('; ')}</p>
          )}
          <Section kind="feat-text" heading={feat.name} rule={`feat:${feat.id}`} rules={feat.text}>
            <Text>{feat.text}</Text>
          </Section>
        </>
      )}
    </>
  );
}

export function FeatsStep(p: P) {
  const { c, set, d } = p;
  const race = lookup.race(d, c.raceId);
  const rslots = featSlots(c, race, d.cls).filter((s) => s.key.startsWith('race:'));
  const levels = asiSlotLevels(c, d.cls);
  const raceGrants = (race?.featCount ?? 0) > 0;
  return (
    <>
      {raceGrants && (
        <p className="feat-banner" role="note">
          Your race ({race?.name}) grants a feat.
        </p>
      )}
      {levels.length > 0 && (
        <p className="feat-hint">
          Ability Score Improvements unlock at levels 4, 8, 12, 16 and 19. Each one appears here
          once your level reaches it.
        </p>
      )}
      {rslots.map((s, i) => (
        <fieldset key={s.key} className="scroll-frame scroll-frame--wide">
          <legend>{s.label}</legend>
          <FeatChooser
            slotKey={s.key}
            pick={s.pick}
            p={p}
            onPick={(v) =>
              set((x) => {
                const f = x.raceFeats.slice();
                f[i] = v;
                return { ...x, raceFeats: f };
              })
            }
          />
        </fieldset>
      ))}
      {levels.map((lv) => {
        const a = c.asi[String(lv)];
        const kind = a?.kind ?? 'asi';
        return (
          <fieldset key={lv} className="scroll-frame scroll-frame--wide">
            <legend>Level {lv}: unlocked</legend>
            <div className="row">
              <label className="radio">
                <input
                  type="radio"
                  checked={kind === 'asi'}
                  onChange={() =>
                    set((x) => ({ ...x, asi: { ...x.asi, [lv]: { kind: 'asi', picks: [] } } }))
                  }
                />{' '}
                Ability Score Improvement (+2)
              </label>
              <label className="radio">
                <input
                  type="radio"
                  checked={kind === 'feat'}
                  onChange={() =>
                    set((x) => ({
                      ...x,
                      asi: { ...x.asi, [lv]: { kind: 'feat', featId: null, abilityPicks: [] } },
                    }))
                  }
                />{' '}
                Feat
              </label>
            </div>
            {kind === 'asi' && (
              <AbilityPicks
                from={[...ABILITIES]}
                count={2}
                picks={a?.kind === 'asi' ? a.picks : []}
                before={scoresBeforeAsi(c, d, lv)}
                onChange={(picks) =>
                  set((x) => ({
                    ...x,
                    asi: { ...x.asi, [lv]: { kind: 'asi', picks: picked(picks) } },
                  }))
                }
              />
            )}
            {kind === 'feat' && (
              <FeatChooser
                slotKey={`lv:${lv}`}
                pick={a?.kind === 'feat' ? a : undefined}
                p={p}
                onPick={(v) =>
                  set((x) => ({ ...x, asi: { ...x.asi, [lv]: { kind: 'feat', ...v } } }))
                }
              />
            )}
          </fieldset>
        );
      })}
      <div className="text">
        Pick two different abilities for +1 each, or the same ability twice for +2.{' '}
        <Help>Scores cap at 20, so an ability already at 20 cannot be raised again.</Help>
      </div>
    </>
  );
}

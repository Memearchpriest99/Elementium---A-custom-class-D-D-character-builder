import { useRef, useState } from 'react';
import { useBodyScrollTop } from '../useBodyScrollTop';
import { lookup } from '../../../core/character/derived';
import { chooseSlots, withSlots } from '../../../core/character/feats';
import { raceSkillSlots } from '../../../core/character/proficiencies';
import { raceBenefit, raceGroups, type RaceGroup } from '../../../core/character/raceSummary';
import { SKILL_BY_ID } from '../../../core/character/skills';
import { type Ability, type Race } from '../../../data/schemas';
import { traitRuleId } from '../../../data/summaries';
import { RaceSkillPicks } from '../ChoicePickers';
import { A, Field, Select, Text, AbilityPicks, inSources, type P } from '../fields';
import { LanguageRow } from '../LanguageRow';
import { Section } from '../Section';
import { RaceArt } from './raceArt';
import { raceImageUrl } from './raceImageUrl';
import './Race.css';

function RaceCard({
  name,
  tag,
  entry,
  pressed,
  onPick,
}: {
  name: string;
  tag?: string;
  entry: Race;
  pressed: boolean;
  onPick: () => void;
}) {
  const url = raceImageUrl(entry.raceName);
  return (
    <button type="button" className="race-card" aria-pressed={pressed} onClick={onPick}>
      <span className="race-card-portrait">
        {url ? (
          <img className="race-card-image" src={url} alt="" loading="lazy" draggable={false} />
        ) : (
          <span className="race-card-fallback">
            <RaceArt raceName={entry.raceName} />
          </span>
        )}
      </span>
      <span className="race-card-stats scroll-frame">
        <span className="race-card-name">
          {name}
          {tag ? <small> ({tag})</small> : null}
        </span>
        <span className="race-card-benefit">{raceBenefit(entry)}</span>
      </span>
    </button>
  );
}

/** The pages of the step: pick the main race, then its subrace, then the racial block. */
type Page = 'race' | 'subrace' | 'block';

export function RaceStep({ c, set, d, sources }: P) {
  const [q, setQ] = useState('');
  // a character that already has a race (a revisit, a loaded file) opens on its racial block
  const [page, setPage] = useState<Page>(() => (c.raceId ? 'block' : 'race'));
  // true once the player has picked the subrace (or the race has none to pick)
  const marker = useRef<HTMLSpanElement>(null);
  useBodyScrollTop(marker, page);
  const [subChosen, setSubChosen] = useState(() => !!c.raceId);
  const needle = q.trim().toLowerCase();
  const allowed = (r: Race) => inSources(r.source, sources);

  const groups = raceGroups(d.races.filter(allowed)).filter(
    (g) =>
      !needle ||
      g.name.toLowerCase().includes(needle) ||
      g.subraces.some((s) => (s.subraceName ?? '').toLowerCase().includes(needle)),
  );

  const race = lookup.race(d, c.raceId);
  const current: RaceGroup | undefined = race
    ? raceGroups(d.races).find((g) => g.name === race.raceName)
    : undefined;
  const subOptions = current
    ? {
        base: current.base && allowed(current.base) ? current.base : null,
        subraces: current.subraces.filter(allowed),
      }
    : null;
  const opt = race?.abilityOptions[c.raceOption];
  const groupsOfChoice = race ? chooseSlots(opt) : [];
  const slots = raceSkillSlots(race);

  const pickRace = (id: string) => set((x) => ({ ...x, raceId: id }));
  const hasSubs = !!subOptions && subOptions.subraces.length > 0;
  /** a main race card: choosing a different race starts its subrace choice over, then the page turns */
  const pickMain = (g: RaceGroup) => {
    const same = race?.raceName === g.name;
    if (!same) {
      pickRace(g.defaultRace.id);
      setSubChosen(false);
    }
    const subs = raceGroups(d.races.filter(allowed)).find((x) => x.name === g.name)?.subraces;
    if (!subs || subs.length === 0) {
      setSubChosen(true);
      setPage('block');
    } else setPage('subrace');
  };

  /** the subrace label is ambiguous when the data lists it under several sources (Genasi, Aasimar...) */
  const sourceTag = (r: Race) =>
    (current?.subraces.filter((s) => s.subraceName === r.subraceName).length ?? 0) > 1
      ? r.source
      : undefined;

  return (
    <>
      <span ref={marker} hidden />
      {page === 'race' && (
        <>
          <Field label="Search">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Race…" />
          </Field>

          <h3 className="race-stage">1. Main race</h3>
          <div className="race-grid">
            {groups.map((g) => (
              <RaceCard
                key={g.name}
                name={g.name}
                entry={g.defaultRace}
                pressed={race?.raceName === g.name}
                onPick={() => pickMain(g)}
              />
            ))}
          </div>
        </>
      )}

      {page === 'subrace' && race && subOptions && (
        <>
          <h3 className="race-stage">2. Subrace · {race.raceName}</h3>
          <div className="race-grid">
            {subOptions.base && (
              <RaceCard
                name={`Standard ${subOptions.base.raceName}`}
                entry={subOptions.base}
                pressed={subChosen && race.id === subOptions.base.id}
                onPick={() => {
                  pickRace(subOptions.base!.id);
                  setSubChosen(true);
                }}
              />
            )}
            {subOptions.subraces.map((s) => (
              <RaceCard
                key={s.id}
                name={s.subraceName ?? s.raceName}
                tag={sourceTag(s)}
                entry={s}
                pressed={subChosen && race.id === s.id}
                onPick={() => {
                  pickRace(s.id);
                  setSubChosen(true);
                }}
              />
            ))}
          </div>
          <div className="race-nav">
            <button type="button" onClick={() => setPage('race')}>
              Back
            </button>
            <button
              type="button"
              className="primary"
              disabled={!subChosen}
              title={subChosen ? undefined : 'Pick a subrace first'}
              onClick={() => setPage('block')}
            >
              Next: racial traits
            </button>
          </div>
        </>
      )}

      {page === 'block' && race && (
        <div className="race-detail">
          <div className="race-nav">
            <button type="button" onClick={() => setPage(hasSubs ? 'subrace' : 'race')}>
              Back
            </button>
          </div>
          <h3 className="race-title">
            {race.raceName}
            {race.subraceName ? ` · ${race.subraceName}` : ''}
            <small className="race-source"> ({race.source})</small>
          </h3>
          <div className="race-stats muted">
            <div>Size {race.size.join('/')}</div>
            <div>Speed {race.speed} ft</div>
            {race.darkvision ? <div>Darkvision {race.darkvision} ft</div> : null}
          </div>

          <h4 className="race-sub">Ability Score Bonuses</h4>
          {race.abilityOptions.length > 1 && (
            <Field label="Ability bonus option">
              <Select
                value={String(c.raceOption)}
                onChange={(v) => set((x) => ({ ...x, raceOption: +v }))}
                options={race.abilityOptions.map((o, i) => ({
                  value: String(i),
                  label: bonusLabel(o.fixed) || `Option ${i + 1}`,
                }))}
              />
            </Field>
          )}
          <div className="race-bonus-line">
            <span>
              Bonus: <b>{bonusLabel(opt?.fixed ?? {}) || 'none fixed'}</b>
            </span>
            {groupsOfChoice.map((g, gi) => {
              const offset = groupsOfChoice.slice(0, gi).reduce((n, x) => n + x.count, 0);
              return (
                <span key={gi} className="race-bonus-choice">
                  <span>{`Choose ${g.count} (+${g.amount} each)`}</span>
                  <AbilityPicks
                    from={g.from}
                    count={g.count}
                    picks={c.racePicks.slice(offset, offset + g.count)}
                    onChange={(p) =>
                      set((x) => ({ ...x, racePicks: withSlots(x.racePicks, offset, p) }))
                    }
                  />
                </span>
              );
            })}
          </div>

          {(slots.picks > 0 || slots.fixed.length > 0) && (
            <>
              <h4 className="race-sub">Skills</h4>
              {slots.fixed.length > 0 && (
                <p>
                  Granted:{' '}
                  <b>{slots.fixed.map((id) => SKILL_BY_ID.get(id)?.name ?? id).join(', ')}</b>
                </p>
              )}
              <RaceSkillPicks c={c} set={set} d={d} />
            </>
          )}

          <h4 className="race-sub">Languages</h4>
          {race.languages.assumed && (
            <p className="note">
              The source lists no languages, so Common and one language of your choice are assumed.
            </p>
          )}
          <LanguageRow c={c} set={set} d={d} source="race" />

          {race.featCount > 0 && (
            <>
              <h4 className="race-sub">Feats</h4>
              <p className="note">
                This race grants {race.featCount} feat{race.featCount > 1 ? 's' : ''}: choose in the
                Feats & ASI step.
              </p>
            </>
          )}

          {race.traits.length > 0 && <h4 className="race-sub">Traits</h4>}
          <div className="race-traits">
            {race.traits.map((t, i) => (
              <Section
                key={i}
                boxed
                kind="racial-trait"
                heading={t.name || 'Description'}
                rule={traitRuleId(t.text)}
                rules={t.text}
              >
                <Text>{t.text}</Text>
              </Section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export const bonusLabel = (f: Partial<Record<Ability, number>>) =>
  Object.entries(f)
    .map(([a, v]) => `${A(a as Ability)} ${v! > 0 ? '+' : ''}${v}`)
    .join(', ');

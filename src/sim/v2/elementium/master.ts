import { masterState } from '../../../core/character/callingMaster';
import type { Axis6 } from '../axes';
import type { KitBuilder, Piece } from './kit';
import type { Extras } from './nodes';

/**
 * Master Calling (`masterCalling.json`): per sub-element a Signature (L3) with its Twist (spend 1 more chi on a Bolt, Blast or
 * Ward), the Deepening (L7), the Imprint trait once the Rite is done (L10), the Body line (L14) and the Apex (L15) with the
 * Imprint's body and apex lines. Every line of the JSON is either valued here or listed as not valued in
 * `docs/sim-findings/v2-judging-elementium.md`. Numbers are the legacy plays (`firePlays`, `earthPlays`, `airPlays`,
 * `waterPlays`, `elementium/model.ts`) where there were any, estimates otherwise. The old flat "Imprints add 15% / 25%" factor
 * is gone: every Imprint line is a piece of its own.
 *
 * Conventions: the benchmark has one enemy (T = 1), so lines that need a second creature are worth a small share; a Twist is
 * one extra chi on one Bolt, Blast or Ward use a round (a pool use, valued like the other chi spends); `$WARDF` (the Ward on
 * yourself) and `$WARDS` (on an ally) are the base Ward values the Ward Twists add to; Body lines are added to the Elemental
 * Body feature (per round of Body) through `extras.body`.
 */
type Lines = Partial<Record<Axis6, string>>;
const ADV1 = '(allyPerAttack * advGain)'; // one ally attack with advantage
const AD_ALL = '(allies * allyPerAttack * advGain)'; // each ally attacks once with advantage
const MOVE = '(0.12 * $DPA)'; // moving an ally out of reach of one attack
const MIRAGE_DIS = '(enemyHit - enemyHit ^ 2)';

export function masterFeatures(kb: KitBuilder, extras: Extras): void {
  const x = kb.x;
  const st = masterState(x.c, x.d);
  if (!st || x.level < 3) return;
  const id = st.sub.id;
  const imp = !st.unawakened ? (st.imprint?.id ?? null) : null;
  const L = x.level;
  const L7 = L >= 7;
  const L10 = L >= 10 && imp !== null;
  const L14 = L >= 14;
  const L15 = L >= 15 && !st.unawakened;
  const lasting = { rounds: 3 };
  const first = { freeFirst: true };
  const bonus = { lane: 'bonus' as const, chi: 1, from: 3, ...lasting, ...first };
  const add = (p: Piece) => kb.add(p);
  /** a utility / mobility estimate */
  const util = (name: string, u: string, from = 3, m?: string) =>
    kb.add({
      name,
      from,
      per: { utility: u, ...(m ? { mobility: m } : {}) },
      source: `${name}: utility or mobility estimate`,
    });
  /** a passive line (no action) */
  const pass = (name: string, per: Lines, from: number) =>
    kb.add({ name, from, per, source: `${name}: estimate` });
  /** an addition to Elemental Body (per round of the form) */
  const body = (per: Lines) => {
    if (!L14) return;
    for (const [a, e] of Object.entries(per) as [Axis6, string][]) (extras.body[a] ??= []).push(e);
  };
  const sum = (xs: string[] | undefined) =>
    xs && xs.length ? xs.map((s) => `(${s})`).join(' + ') : '';
  const withHost = (host: 'ward' | 'blast', base: Lines): Lines => {
    const out: Lines = { ...base };
    for (const [a, xs] of Object.entries(extras[host]) as [Axis6, string[]][])
      out[a] = [out[a], sum(xs)].filter(Boolean).join(' + ');
    return out;
  };
  const merge = (...ls: Lines[]): Lines => {
    const out: Lines = {};
    for (const l of ls)
      for (const [a, e] of Object.entries(l) as [Axis6, string][])
        out[a] = out[a] ? `(${out[a]}) + (${e})` : e;
    return out;
  };
  const blastAvg = x.has('outer-fire-damage-d') ? 10.5 : 7;
  const wardBase = (): Lines =>
    withHost('ward', {
      survivability: '$WARDF',
      support: '0.4 * $WARDS',
    });
  const blastBase = (): Lines =>
    withHost('blast', { damage: `(attacks - 1) * strike + T * ${blastAvg} * $SD` });
  /** Bolt Twist: one extra chi on one bolt, a free rider (a pool use a round) */
  const twBolt = (name: string, per: Lines, from = 3) =>
    add({
      name: `${name} (Bolt Twist)`,
      from,
      lane: 'free',
      chi: 1,
      per,
      source: `${name}: Bolt Twist`,
    });
  /** Blast Twist: the Blast (1 chi) plus 1 more */
  const twBlast = (name: string, per: Lines, from = 5, chi = 2) =>
    add({
      name: `${name} (Blast Twist)`,
      from,
      lane: 'action',
      chi,
      per: merge(blastBase(), per),
      source: `${name}: Blast Twist`,
    });
  /** Ward Twist: the Ward (1 chi) plus 1 more (a Reaction, so it replaces the plain Ward that round) */
  const twWard = (name: string, per: Lines, from = 3, chi = 2) =>
    add({
      name: `${name} (Ward Twist)`,
      from,
      lane: 'reaction',
      chi,
      per: merge(wardBase(), per),
      source: `${name}: Ward Twist`,
    });

  switch (id) {
    case 'animal': {
      const wolf = imp === 'wolf' && L10;
      const bear = imp === 'bear' && L10;
      const venom = imp === 'serpent' && L10;
      // 1d8 bludgeoning, no modifier (owner decision 2026-11-22; it was 1d6)
      const dmg = wolf ? '(hitAdv * 4.5 + critAdv * 4.5)' : '(hit * 4.5 + crit * 4.5)';
      const att = `(1 + ${L7 ? 1 : 0})`;
      // a decoy of 4 x level hit points (6 x for the Bear; Round M, back from level + PB) draws about a fifth of the enemy's attacks
      const soak = `min(${bear ? '(6 * level)' : '(4 * level)'} / 3, 0.2 * enemyDpr * enemyHit)`;
      const beast: Lines = {
        damage: `${att} * ${dmg}` + (L15 && imp === 'hawk' ? ` + ${att} * hit * prof` : ''),
        support: `0.3 * ${soak}`,
        control: '0', // its hit triggers wood's additional effect, which the Bolt additional effect already prices (no double effect)
        survivability: `0.25 * ${soak}` + (bear ? ' + $EFF * level / 3' : ''), // final audit 2: temporary hit points at 0.8 like the other self gifts
      };
      add({
        name: 'Heartwood Beast',
        until: 14,
        lane: 'action',
        chi: 2,
        ...first,
        ...lasting,
        per: beast,
      });
      // Wild Heart (L15): the beast stays; a destroyed one (a third of the fights) is summoned again with the Action
      add({
        name: 'The Wild Heart',
        from: 15,
        per: Object.fromEntries(Object.entries(beast).map(([a, e]) => [a, `0.9 * (${e})`])),
      });
      // Bear apex: the beast's hit grapples (once per short rest): a grappled creature has its speed 0 for about two rounds
      if (L15 && bear)
        add({
          name: 'Bear apex (grapple)',
          from: 15,
          uses: { per: 'short' },
          rounds: 2,
          per: { control: 'hit * pFail * 0.2 * enemyDpr' }, // a grappled creature has speed 0: 0.2
        });
      twWard('Through the Beast', { support: '0.15 * $WARDS' });
      util('Heartwood Beast (companion)', '1.5');
      util('Feral Wisdom', '1', 7);
      // the beast flies, not you (judge fix: it was 1.5 mobility); the body lines are Body-only: +10 ft = 0.3 (Swift Body), fly 30 = 1.5 (Stormborne fly 30)
      if (imp === 'hawk' && L10) util('Hawk (flying beast, doubled bolt range)', '1', 10);
      if (L14 && imp === 'hawk') util('Hawk body (fly 30 ft)', '0', 14, '1.5');
      if (L14 && imp === 'wolf') util('Wolf body (+10 ft)', '0', 14, '0.3');
      if (L15 && imp === 'wolf')
        pass('Pack apex (second beast)', { support: `0.15 * ${AD_ALL}` }, 15);
      if (venom) body({ damage: 'min(T, 2) * 7 * $SD * 0.8' }); // toxic aura 2d6, Con save for half
      if (venom) pass('Venom (ignores poison resistance)', { damage: '0.05 * action' }, 10);
      break;
    }
    case 'knowledge': {
      util('Rootsight', '3');
      if (L7) util('Perfect Recall', '2', 7);
      if (L >= 15) util('Root Network', '2', 15);
      twWard('Study', { survivability: '$HOY * $ONE' });
      twBlast('Study', { support: `${ADV1} * min(1, T * pFail)` });
      const die = L15 && imp === 'seer' ? 7.1 : L14 && imp === 'seer' ? 4.5 : 3.5;
      if (imp === 'archivist' && L10) {
        add({ name: 'Archivist', from: 10, per: { damage: 'prof * $P1' } });
        if (L14) pass('Archivist body (two types)', { damage: '0.3 * prof * $P1' }, 14);
      }
      if (imp === 'warden' && L10) {
        add({ name: 'Prepared Ground', from: 10, per: { damage: '0.6 * prof * $P1' } });
        add({
          name: 'Prepared Ground (reaction Bolt)',
          from: 10,
          lane: 'reaction',
          chi: 1,
          per: { damage: '0.5 * strike' },
        });
        util('Prepared Ground (a mile of range)', '1', 10);
        if (L15) pass('Sentinel Ground', { control: '$P1 * 0.2 * enemyDpr' }, 15);
      }
      if (imp === 'seer' && L10)
        add({
          name: 'Foresight',
          lane: 'reaction',
          chi: 1,
          from: 10,
          per: {
            survivability: `incoming * ${die} / 20 / enemyHit * 0.6`,
            support: `allyDpr * ${die} / 20 / allyHit * 0.6`,
          },
        });
      if (imp === 'teacher' && L10)
        add({
          name: 'Teacher',
          from: 10,
          per: { support: `allies * ${L15 ? 1 : L14 ? 0.9 : 0.5} * mod * allyHit` },
        });
      break;
    }
    case 'blade': {
      const count = Math.max(1, Math.floor(x.prof / 2));
      const cleaver = imp === 'cleaver' && L10;
      const die = cleaver ? 3.5 : 2.5;
      const needle = imp === 'needle' && L10 ? ` + 0.05 * ${count} * ${die}` : '';
      const swarm = `${count} * (hit + crit) * ${die}${needle}`;
      add({
        name: 'Blade Swarm',
        until: 14,
        lane: 'action',
        chi: 2,
        ...first,
        ...lasting,
        per: {
          damage: swarm,
          support: '5 * 0.75 / 3', // Round F/L: one ally gains 4 temporary hit points when the swarm appears (the Fold convention)
          // Cleaver: the temporary hit points are the Body line (level 14 only, judge fix: they were credited from level 10)
          // Round D: the speed halving needs three blades (a creature hit by three or more blades)
          ...(cleaver && count >= 2 ? { control: '0.1 * enemyDpr' } : {}),
          ...(cleaver && L14 ? { survivability: '$EFF * prof / 3' } : {}),
        },
      });
      // the speed halving of a Cleaver swarm goes on at level 15 (judge fix: it was dropped when Endless Armory took over)
      add({
        name: 'Endless Armory',
        from: 15,
        per: {
          damage: swarm,
          // Round G: the apex says the first time you send the blades each combat counts as using Blade Swarm: the once-a-combat temporary hit points go on
          support: '5 * 0.75 / 3',
          ...(cleaver && L14 ? { survivability: '$EFF * prof / 3' } : {}),
          ...(cleaver && count >= 2 ? { control: '0.1 * enemyDpr' } : {}),
        },
      });
      // Through the Blades: the blades add 1d4 per two blades to the Ward and the Ward may cover an ally within 30 ft
      twWard('Through the Blades', {
        survivability: `$HOY * (min(4.5 + mod + level + $MATCH * prof + ${2.5 * Math.ceil(count / 2)}, $DPA) - min(4.5 + mod + level + $MATCH * prof, $DPA))`,
        support: '0.3 * $WARDS', // an ally within 15 ft: 0.4 base + 0.3 (5 ft 0.4, 10 ft 0.6, 15 ft 0.7)
      });
      twBolt('Through the Blades', { damage: '0.1 * strike' });
      twBlast('Through the Blades', { damage: `T * pFail * ${Math.ceil(count / 2)} * ${die}` });
      if (L7) {
        // each blade near the attacker strikes back on a Ward
        add({
          name: 'Whirling Guard',
          from: 7,
          per: { damage: `$HOY * ${Math.min(count, 2)} * hit * ${die}` },
        }); // Round G: up to two blades
        util('Blade Deepening (10 minutes)', '1', 7);
      }
      if (imp === 'aegis' && L10) {
        add({
          name: 'Aegis',
          from: 10,
          per: { survivability: `acValue * ${count >= 4 ? 2 : count >= 2 ? 1 : 0}` },
        });
        if (L14) util('Aegis body (ignore difficult terrain)', '0', 14, '0.2'); // Skirmisher 0.4 always on, Body only
        if (L15)
          pass(
            'Aegis apex (a blade interposes: 1d10 + Con)',
            {
              survivability: '$HOY * min(5.5 + mod, $DPA)',
              support: '0.75 * min(5.5 + mod, $DPA) * min(1, hitsTaken)',
            },
            15,
          );
      }
      if (imp === 'chakram' && L10)
        add({
          name: 'Chakram',
          from: 10,
          per: { damage: `0.5 * hit * ${die} * ${L15 ? 2 : 1}` }, // one ricochet attack a turn (two from the Apex), not one per blade
        });
      if (imp === 'needle' && L10) {
        pass(
          'Needle (critical hit: speed 0)',
          { control: 'min(1, ' + count + ' * crit) * 0.2 * enemyDpr' },
          10,
        ); // Round L
        if (L14) util('Needle body (initiative)', '0.3', 14);
        if (L15) pass('Needle apex (bleed)', { damage: `0.1 * ${count} * ${die}` }, 15);
      }
      // Round D: the prone save became an ally Reaction attack (as Lead from the Front, Bolt: an ally attack, no modifier)
      if (cleaver && L15 && count >= 3)
        pass('Cleaver apex (ally Reaction attack)', { support: 'allyPerAttack * $P1 * 0.5' }, 15);
      util('Bend metal (Blade)', '0.5');
      break;
    }
    case 'war': {
      // temporary hit points (doubled next to a foe, always from the Apex) are one pool a fight, not one a round
      add({
        name: "Vanguard's Cry",
        lane: 'bonus',
        chi: 1,
        from: 3,
        ...first,
        ...lasting,
        // the temporary hit points cannot absorb more than the allies take in the fight (three quarters of the enemy hits)
        per: {
          // owner decision 2026-11-22: every ally of your choice gains PB (doubled within 5 ft of a foe, about half the uses: x 1.5; always doubled from the Apex)
          support: `min(allies * prof * ${L15 ? 2 : 1.5}, 0.75 * enemyDpr * enemyHit * 3) / 3`,
        },
      });
      add({
        name: 'Lead from the Front (Bolt)',
        lane: 'action',
        chi: 1,
        from: 3,
        per: { support: 'allyPerAttack * $P1 * 0.5' }, // an ally attacks with its Reaction, no damage modifier
      });
      twBlast('Lead the line', { support: `0.2 * ${AD_ALL}` }); // allies are spared and move 10 ft
      twWard('Lead the line', {
        support: `min(ceil(level / 3), min(4.5 + mod + level + $MATCH * prof, $DPA)) * $EFF`, // Round D: a third of the level, was half
      });
      if (L7) util("Warlord's Presence", '2.5', 7); // Athletics and a second skill, expertise
      if (imp === 'bulwark' && L10) {
        add({
          name: 'Bulwark',
          from: 10,
          per: { support: '0.15 * $DISYOU' }, // final audit 2: "against creatures other than you": no survivability
        });
        if (L14)
          pass('Bulwark body (temp hp)', { survivability: 'prof * 0.8 * min(1, hitsTaken)' }, 14);
        if (L15)
          pass(
            'Bulwark apex (take half for an ally)',
            { support: '0.25 * $DPA * min(1, hitsTaken)' },
            15,
          );
      }
      if (imp === 'marshal' && L10) {
        add({
          name: 'Marshal',
          from: 10,
          // Round D: the apex die is 1d4 again (support); your own die once a round adds its mean / 20 to one bolt's hit chance
          // (owner decisions 2026-11-22: 1d4 -> 1d6, so Marshal damage stays over the 0.8 floor with Medium armor in the engine)
          per: {
            support: `allyDpr * 2.5 / 20 / allyHit * 0.35`,
            damage: '3.5 / 20 * strike / hit',
            control: '$P1 * 0.06 * enemyDpr', // Round L: speed -10 ft
          },
        });
        if (L14) util('Marshal body (initiative)', '0.5', 14);
      }
      if (imp === 'dread' && L10) {
        add({ name: 'Dread', from: 10, per: { control: 'pFail * $DIS * 0.5' } });
        if (L15) pass('Dread apex (frightened)', { control: 'pFail * $DIS * 0.3' }, 15);
      }
      if (imp === 'spearhead' && L10) {
        add({
          name: 'Spearhead',
          from: 10,
          per: {
            damage: 'prof * hit * 0.5',
            control: '$P1 * 0.06 * enemyDpr', // Round L: speed -10 ft
            support: '4 * 0.75 / 3', // Round L: one ally gains 4 temporary hit points
          },
        });
        // allies' speed is not the character's mobility (judge fix: it was 0.5); the body is +10 ft in Body near a foe (Swift Body 0.3)
        if (L14) util('Spearhead body (+10 ft near a foe)', '0', 14, '0.3');
        if (L15) pass('Spearhead apex (ally reaction move)', { support: `0.3 * ${ADV1}` }, 15);
      }
      break;
    }
    case 'ice': {
      const cap = `(prof + ${L7 ? 1 : 0})`;
      const cov = `((min(1, 1 * $HITS / ${cap})) ^ 3 + (min(1, 2 * $HITS / ${cap})) ^ 3 + (min(1, 3 * $HITS / ${cap})) ^ 3)`;
      add({
        name: 'Rime',
        ...bonus,
        per: {
          control: `(0.1 * enemyDpr${L7 ? ' + $ONE / 3' : ''}) * ${cov} / 3`, // Round G: Frozen = speed halved (0.1 of an enemy round); the Deepening's disadvantage comes once each time it becomes Frozen (about once in three rounds)
          damage: `2.5 * min(${cap}, 2 * $HITS) * (1 + 0.5 * (T - 1)) / 3`,
        },
      });
      // Twists: two counters instead of one (a quicker Freeze); Blast and Ward give counters too
      twBolt('Rime', { control: `0.5 * ${cov} * $ONE / 3`, damage: '0.1 * strike' });
      twBlast('Rime', { control: '0.3 * T * pFail * $ONE' });
      twWard('Rime', { control: '0.3 * $ONE', survivability: '0.3 * $ONE' });
      if (L7) {
        util('Deep Winter', '2', 7, '0.1'); // Survival, snow and ice never slow you (Skirmisher is 0.4 for all difficult terrain)
        pass('Deep Winter (lasting rime, +1 counter)', { control: '0.1 * $ONE' }, 7);
      }
      if (L15)
        pass(
          'Ice apex (two creatures Rimed)',
          { control: '0.3 * $ONE', damage: '0.25 * 2.5 * prof' },
          15,
        );
      if (imp === 'glacier' && L10) {
        add({
          name: 'Glacier',
          from: 10,
          per: { survivability: 'acValue * 0.5', support: 'acValue * 0.25' }, // Round D: one ally, was all allies
        });
        if (L14) util('Glacier body (no prone, difficult terrain)', '0', 14, '0.2'); // Skirmisher 0.4 always on, Body only
        if (L15)
          pass(
            'Glacier apex (+2 AC vs rimed)',
            { survivability: 'acValue * 0.5' }, // Round G: the +2 is yours alone, the ally keeps +1
            15,
          );
      }
      if (imp === 'blizzard' && L10) {
        add({ name: 'Blizzard', from: 10, per: { control: '0.3 * $ONE * (T - 1) + 0.1 * $ONE' } });
        if (L14)
          pass(
            'Blizzard body (ranged attacks have disadvantage)',
            { survivability: '0.4 * $DISYOU' },
            14,
          );
        if (L15) pass('Blizzard apex (Shatter on all rimed)', { damage: '0.2 * 2.5 * prof' }, 15);
      }
      if (imp === 'icicle' && L10) {
        add({ name: 'Icicle', from: 10, per: { damage: '0.3 * 2.5 * prof' } });
        if (L14)
          pass('Icicle body (first bolt crits 19-20)', { damage: '0.05 * $P1 * (4.5 + mod)' }, 14);
        if (L15) pass('Icicle apex (rime stays)', { damage: '0.3 * 2.5 * prof' }, 15);
      }
      if (imp === 'snowfall' && L10) {
        // the trait is the allies' speed (judge fix: it was 1 mobility); the body is +10 ft (0.3) and walking on water (0.15)
        if (L14) util('Snowfall body (walk on water, +10 ft)', '0', 14, '0.45');
        if (L15) pass('Snowfall apex (allies move on Frozen)', { support: `0.3 * ${MOVE}` }, 15);
      }
      break;
    }
    case 'blood': {
      add({
        name: 'Crimson Strings',
        lane: 'action',
        chi: 2,
        from: 3,
        ...first,
        // Round F: a willing ally also gains 4 temporary hit points (the Fold convention)
        per: { control: 'pFail * enemyDpr * (0.3 + 0.06)', support: `${MOVE} + 4 * 0.75 / 3` }, // 20 ft of an ally's move (2 x MOVE), half for the either-or target
      });
      add({
        name: 'Strings on an ally',
        lane: 'bonus',
        chi: 1,
        from: 7,
        per: { support: `1.5 * ${MOVE}` },
      }); // 15 ft
      twBolt('Tether', { control: 'hit * enemyDpr * 0.1' }); // it cannot move more than 10 ft from where it was hit: about -20 ft of speed, 0.1 (Iron Tether)
      twBlast('Blood', { control: 'T * pFail * enemyDpr * 0.25' });
      twWard('Blood', { support: MOVE }); // Round G: an ally up to 10 ft (was 15 ft, 1.5 * MOVE)
      if (L7) util('Rolling Tide', '1.5', 7); // Medicine, blood sense
      // Round D: Rolling Tide also gives the first 15 ft of a Strung creature's move (was 10): a third more of the Strings' control
      if (L7) pass('Rolling Tide (15 ft of direction)', { control: '0.03 * pFail * enemyDpr' }, 7);
      // (judge fix: the 0.5 mobility for moving ANOTHER creature is gone; control and support already price the move)
      // Round D: the second creature of Crimson Tide must be a willing ally (no control, one more Strings move)
      body({ support: MOVE });
      if (L15)
        pass(
          'Blood apex (two Strung, a Reaction move)',
          { control: '0.15 * pFail * enemyDpr * 0.5 + 0.04 * enemyDpr / 3' }, // Round G: the Reaction move is of a hostile Strung creature, once per combat: 5 ft of its move (0.04, as the Marionette apex) a third of the rounds; no ally move any more
          15,
        );
      if (imp === 'marionette' && L10) {
        add({ name: 'Marionette', from: 10, per: { control: '0.15 * pFail * enemyDpr * 0.5' } });
        if (L15) pass('Marionette apex (free 5 ft move)', { control: '0.04 * enemyDpr' }, 15); // Round D: 5 ft, was 10
      }
      if (imp === 'clot' && L10) {
        add({ name: 'Clot', from: 10, per: { control: 'pFail * enemyDpr * 0.2' } }); // speed 0 until the end of its next turn: 0.2
        if (L15) pass('Clot apex (no reactions)', { control: '0.05 * enemyDpr * pFail' }, 15);
      }
      if (imp === 'puppeteer' && L10) {
        add({
          name: 'Puppeteer',
          from: 10,
          per: { control: 'pFail * enemyDpr * 0.1 + (T - 1) * pFail * enemyDpr / 2' },
        });
        if (L15)
          pass(
            'Puppeteer apex (every Strung, advantage)',
            { control: '0.1 * pFail * enemyDpr' },
            15,
          );
      }
      if (imp === 'surge' && L10) {
        add({ name: 'Surge', from: 10, per: { support: `0.2 * $EFF * mod + ${ADV1}` } });
        if (L14)
          pass(
            'Surge body (heal prof when moving an ally)',
            { survivability: 'prof * $EFF * 0.5' },
            14,
          );
        if (L15)
          pass(
            'Surge apex (the ally attacks or Dashes)',
            { support: 'allyPerAttack * allyHit * 0.5' },
            15,
          );
      }
      break;
    }
    case 'plasma': {
      const back = L >= 15 ? 0.125 : 0.25;
      const n = Math.max(1, x.prof - 1);
      const oc = '$P1 * 2.5 * max(1, floor(level / 3)) * $MULT'; // Round E2: 1d4 per three levels
      add({
        name: 'Overcharge',
        lane: 'reaction',
        chi: 1,
        from: 3,
        uses: { per: 'long', n },
        per: { damage: oc, survivability: `-${back} * 2.5 * max(1, floor(level / 3)) * $P1` },
      });
      // the body frees Overcharge of chi but halves the temporary hit points of the Body
      body({ survivability: '-(2 * level) / 3 / 2' });
      // Twists: advantage on a bolt, +2 to the Blast DC, the Ward burns the attacker
      twBolt('Plasma', { damage: 'strikeAdv - strike' });
      twBlast('Plasma', {
        damage: 'T * 7 * (clamp((dc + 2 - tgtSave - 1) / 20, 0, 1) - pFail) * 0.5',
      });
      twWard('Plasma', { damage: '$HOY * (prof + mod)' });
      pass('Plasma (bolt hit halves speed)', { control: '0.1 * enemyDpr * $P1' }, 3); // Round E2: speed halved 0.1 of an enemy round
      // Round E2: the first bolt hit each combat gives one ally 8 temporary hit points (0.75 per point, once a combat = a third a round)
      add({
        name: 'Plasma (ally temporary hit points)',
        from: 3,
        uses: { per: 'fight', n: 1 },
        per: { support: '8 * 0.75' },
      });
      if (L7) util('Critical Mass (Arcana, plasma Bend)', '1.5', 7);
      if (L7)
        pass(
          'Critical Mass (19-20 on Overcharge)',
          { damage: '0.015 * 2.5 * max(1, floor(level / 3)) * $P1' },
          7,
        );
      if (imp === 'arc' && L10) {
        add({ name: 'Arc', from: 10, per: { damage: `0.06 * ${oc} * ${L15 ? 2 : 1}` } }); // Overcharge is use-limited: about 0.3 of the rounds
        pass('Arc body (advantage on Dex saves)', { survivability: '0.02 * incoming' }, 14);
      }
      if (imp === 'beam' && L10) {
        util('Beam (doubled range, cover)', '0.5', 10);
        if (L14) util('Beam body (darkvision, no glare)', '0.5', 14);
        if (L15) pass('Beam apex (pierce a second creature)', { damage: `0.1 * ${oc}` }, 15);
      }
      break;
    }
    case 'ash': {
      const cap = L >= 18 ? 3 : 2;
      add({
        name: 'Ashfall',
        lane: 'action',
        chi: 2,
        from: 3,
        ...first,
        ...lasting,
        per: {
          damage: `min(T, ${cap}) * 2.5 + ${L15 ? `min(T, ${cap}) * ${imp === 'cinder' ? 7 : 3.5} * $SD` : '0'}`,
          control: `min(T, ${cap}) * pFail * $ONE`,
          // Round E2: you and up to two allies gain 8 temporary hit points when it appears (once a combat; the text says 8, a flat number, not proficiency)
          support: '8 * 0.75 / 3',
          survivability: '8 * $EFF / 3',
        },
      });
      twBolt('Ash', { control: '0.05 * $DPH' }); // dusted: a -1 penalty to the next attack roll: 0.05 per point (Rattling Bolt, Crippling Strike); Round G: -1, was -2
      twBlast('Ash', { control: '0.1 * enemyDpr' }); // difficult terrain and light obscurement
      twWard('Ash', { control: '0.05 * $DPH', survivability: '$HOY * 0.05 * $DPH' });
      util('Ashfall (smoke and ash)', '0.5');
      if (L7) util('Smoldering Field (Survival)', '1', 7); // the Survival proficiency is the Deepening's (judge fix: it was credited from level 3)
      // Round E2: a wider, movable cloud priced like Sandstorm's (obscurement only matters against more than one creature)
      if (L7)
        pass(
          'Ashfall (30 ft radius, movable cloud)',
          { control: '0.1 * pFail * 0.12 * enemyTotal' },
          7,
        );
      // Round E2: Pyroclast also halves the speed of a creature that fails (0.1 of an enemy round)
      if (L15)
        pass(
          'Pyroclast (speed halved)',
          { control: `min(T, ${cap}) * pFail * 0.1 * enemyDpr` },
          15,
        );
      body({ control: '0.3 * pFail * $DIS' }); // the cloud follows you
      if (imp === 'cinder' && L10) {
        add({
          name: 'Cinder',
          from: 10,
          per: { damage: `min(T, ${cap}) * pFail * ceil(mod / 2)` },
        });
        util('Cinder body (walk through fire)', '0.5', 14);
      }
      if (imp === 'smoke' && L10) {
        add({
          name: 'Smoke',
          from: 10,
          per: { survivability: '0.3 * $DISYOU', support: '0.3 * $DISYOU' },
        });
        util('Smoke body (stealth)', '1', 14);
        if (L15) pass('Smoke apex (no reactions, 10 ft sight)', { control: '0.3 * $DIS' }, 15);
      }
      break;
    }
    case 'arcana': {
      const dbl = imp === 'burning-script' && L10 ? '(1 + 1 / 6)' : '1'; // doubled on the first hit of each combat
      const brand = '$P1 * ceil(mod / 3)'; // Round E2: a third of the Charisma modifier
      add({
        name: 'Arcane Brand',
        ...bonus,
        per: {
          damage: `${brand} * ${dbl}`,
          control: '0.1 * enemyDpr * $P1', // Round E2: a bolt or Blast hit on the branded creature halves its speed until the start of your next turn
          support: '6 * 0.75 / 3', // Round G: one ally gains 6 temporary hit points when you brand it (once a combat; was 8)
          // its attack rolls against YOU have disadvantage: survivability only (judge fix: it also counted 0.25 $DIS as control)
          survivability: '0.125 * $DISYOU', // Round E2: the first attack roll it makes against you each round (half of 0.25)
        },
      });
      twBolt('Rune', { damage: '0.05 * strike' }); // ignores fire resistance
      twBlast('Rune', { support: '0.1 * $DPA' }); // ends a magical effect on each creature
      twWard('Rune', { survivability: '$HOY * (min($WARD + 4.5, $DPA) - min($WARD, $DPA))' }); // Round E2: an additional 1d8 (no Charisma modifier)
      util('Arcane Brand (lore)', '2');
      if (L7) {
        util('Arcane Deepening (two brands)', '1.5', 7);
        pass('Arcane Deepening (second brand)', { damage: `0.2 * ${brand}` }, 7);
      }
      body({ survivability: '0.25 * $HOY * prof' });
      if (L15)
        pass(
          'Arcane apex (three brands, advantage on saves)',
          { support: '0.03 * incoming / 3', damage: `0.2 * ${brand}` }, // Round E2: once a combat, advantage on a save (Mirror body convention 0.03 of incoming)
          15,
        );
      if (imp === 'warding-circle' && L10) {
        add({
          name: 'Warding Circle',
          from: 10,
          per: { support: '0.02 * $DPH' }, // Round G: -1 (was -2, 0.04); -2 on one attack roll a round against an ally: 0.05 per point x DPH, about 0.4 of the attacks (final audit 2: no survivability, it is allies only)
        });
        pass('Circle body (advantage on saves vs magic)', { survivability: '0.03 * incoming' }, 14);
        if (L15)
          pass(
            'Circle apex (the branded creature burns when it hits an ally)',
            { damage: '0.7 * prof * min(1, hitsTaken)' }, // Round E2: fire damage equal to proficiency once a round (Retaliating Ward convention 0.7 of a hit)
            15,
          );
      }
      if (imp === 'burning-script' && L10) {
        util('Burning Script (runes that last a day)', '1', 14);
        if (L15)
          pass('Script apex (the Brand passes on, +1 chi)', { damage: `0.1 * ${brand}` }, 15);
      }
      break;
    }
    case 'dragon': {
      const reach = `min(T, ${L >= 15 ? 2.5 : 2})`;
      const uses = { per: 'fight' as const, n: L14 ? 2 : 1 + 2 / 3, key: 'dragons-breath' };
      const pf = `clamp((dc + ${L >= 15 ? 2 : 0} - tgtSave - 1) / 20, 0, 1)`; // Round M: the Blast DC, 2 higher at the Apex (Round E2's -1 / equal / +5 ladder is gone)
      const wrath = imp === 'red' && L10;
      add({
        name: "Dragon's Breath",
        lane: 'action',
        from: 3,
        uses,
        play: 'breath', // the breath and its fear are one use
        per: {
          damage:
            `${reach} * 3.5 * max(2, floor(level / 3)) * ${wrath ? '1.15' : '1'} * $SD` +
            (wrath && L15 ? ` + ${reach} * pFail * 7` : ''),
          support: '4 * 0.75', // Round E2: one ally within 30 ft gains 4 temporary hit points when you exhale
          ...(imp === 'gold' && L10 ? { support: 'allies * prof * $EFF * 0.5' } : {}),
        },
      });
      add({
        name: "Dragon's Breath (fear)",
        lane: 'action',
        from: 3,
        uses,
        play: 'breath',
        rounds: 3,
        per: { control: `${reach} * $DIS * (${pf} + ${pf} ^ 2 + ${pf} ^ 3) / 3` },
      });
      twBolt('Scales', { survivability: '(mod + prof) * 0.8' }); // temporary hit points
      twBlast('Scales', { control: '$T3 * pFail * $DIS * 0.3' });
      twWard('Scales', { control: `pFail * $DIS * 0.5 * clamp((dc - tgtSave) / 20 + 0.5, 0, 1)` });
      util('Draconic presence', '1.5');
      add({
        name: 'Wings of fire (half your speed, hover, short rest)',
        from: 7,
        uses: { per: 'short', n: 1 },
        per: { mobility: 'speed / 20' }, // Round M: fly half your speed (Round H had a fifth, Round G a quarter), 1 point per 10 ft (12-18 ft at levels 8-18; final audit 3: it was a flat 1, under at the higher levels); the short-rest use halves it (Slipstream convention)
      });
      body({ control: `$DIS * 0.3 * ${pf}` }); // frighten nearby creatures on transforming
      if (imp === 'gold' && L10) {
        util('Gold body (languages, Insight, Persuasion)', '1.5', 14);
        if (L15)
          pass(
            'Gold apex (allies resist fear and charm)',
            { support: '0.03 * allies * allyDpr' },
            15,
          );
      }
      if (wrath) util('Red body (Intimidation)', '0.3', 14);
      break;
    }
    case 'sand': {
      const ac = L15 ? 2 : 1;
      add({
        name: 'Sandstorm',
        lane: 'bonus',
        chi: 2,
        from: 3,
        ...first,
        ...lasting,
        per: {
          damage: 'min(T, 2) * 3.5', // Round D: 2d6 -> 1d6
          survivability: '$EFF * 2 * prof / 3', // temporary hit points at 0.8 (final audit 2)
          support: `min(T, 2) * pFail * allies * allyDpr * (${ac} / 20 / allyHit) / max(1, T)`,
          control: 'min(T, 2) * pFail * 0.12 * enemyTotal', // heavily obscured for those outside it
        },
      });
      twBlast('Sand', { control: '0.1 * enemyDpr' });
      twWard('Sand', { control: 'pFail * $ONE * 0.5', survivability: '0.5 * $HOY * $ONE' });
      util('Sand shaping', '1');
      if (L7) util('Sandstorm (Survival, ignore loose ground)', '1.5', 7);
      if (L7)
        pass('Sandstorm (radius 20, moves)', { control: '0.1 * pFail * 0.12 * enemyTotal' }, 7);
      // Round E2: the speed halving moved from the Scour Imprint to the Deepening (Dune Walker), speed halved 0.1 of an enemy round
      if (L7)
        pass('Dune Walker (speed halved)', { control: 'min(T, 2) * pFail * 0.1 * enemyDpr' }, 7);
      body({ control: '0.2 * pFail * 0.12 * enemyTotal', support: '0.1 * allyDpr' }); // storm centred on you
      // Round E2: the Dust Devil's prone is gone (AC -2 stays in the Sandstorm line); Scour is now cover-ignoring, a small damage line
      if (imp === 'scour' && L10) {
        add({ name: 'Scour', from: 10, per: { damage: '0.03 * action' } });
        pass(
          'Scour body (resist nonmagical weapons in the storm)',
          { survivability: '0.15 * incoming' },
          14,
        );
        if (L15) pass('Scour apex (no cover)', { damage: '0.03 * action' }, 15);
      }
      if (imp === 'hourglass' && L10) {
        add({ name: 'Hourglass', from: 10, per: { survivability: '0.5 * $HOY * $ONE' } });
        if (L14)
          pass(
            'Hourglass body (+prof AC once per round)',
            { survivability: 'acValue * prof * 0.5' },
            14,
          );
        if (L15) pass('Hourglass apex (no reactions)', { control: '0.05 * enemyDpr * pFail' }, 15);
      }
      break;
    }
    case 'glass': {
      add({
        name: 'Shard Skin',
        ...bonus,
        per: {
          damage: `(hitsTaken + $HOY * ${L7 ? 0.5 : 0.25}) * mod`,
          // Round E2: the damaged creature's speed is halved (0.1 of an enemy round), reduced to 0 from the Deepening (0.15)
          control: `${L7 ? 0.2 : 0.1} * enemyDpr * $HOY`, // halved 0.1, reduced to 0 from the Deepening 0.2 (Round M: same words as Pocket Space; Round G had -30 ft = 0.14)
          // Round E2: once a round, a melee hit on an ally within 10 ft is reduced by proficiency (old Circle apex convention 0.75)
          support: '0.75 * min(prof, $DPA) * min(1, hitsTaken)',
        },
      });
      twBolt('Glass', { control: '0.1 * enemyDpr * hit' }); // Round D: a hit also halves the target's speed (speed halved 0.1 of an enemy round)
      twBlast('Glass', { damage: 'T * pFail * prof' });
      twWard('Glass', { damage: '$HOY * mod', support: '0.3 * $WARDS' }); // Round D: the Ward may cover an ally within 15 ft (Blade convention 0.3)
      util('Glass shaping', '1');
      if (L7) util('Glass Deepening (Perception, see through glass)', '1.5', 7);
      if (L15) pass('Glass apex (lasts, shards burst)', { damage: '0.2 * hitsTaken * mod' }, 15);
      if (imp === 'mirror' && L10) {
        add({
          name: 'Mirror',
          from: 10,
          per: { damage: '(1 - enemyHit) * min(1, hitsTaken + 1) * mod * 0.5' },
        });
        pass('Mirror body (advantage on saves)', { survivability: '0.03 * incoming' }, 14);
        if (L15) pass('Mirror apex (reflect a ranged hit)', { damage: '0.3 * mod' }, 15);
      }
      if (imp === 'razor' && L10) {
        add({ name: 'Razor', from: 10, per: { damage: '$P1 * mod * 0.3' } });
        pass('Razor body (+prof on melee)', { damage: '0.1 * prof' }, 14);
      }
      break;
    }
    case 'space': {
      add({
        name: 'Fold',
        lane: 'bonus',
        chi: 1,
        from: 3,
        ...first,
        per: {
          damage: '(hitAdv - hit) * (4.5 + mod) + mod * 0.7', // advantage on the first bolt plus the slash
          control: `${L7 ? 0.2 : 0.1} * enemyDpr`, // Round E2: the creature next to the arrival space has its speed halved (reduced to 0 from the Deepening, 0.2 as Iron Bands)
        },
      });
      add({
        name: 'Fold (ally move)',
        lane: 'bonus',
        chi: 1,
        from: 3,
        ...first,
        ...lasting,
        per: { support: `(0.2 * $DPA) / 3 + 4 * 0.75 / 3` }, // the first Fold of an ally each combat (judge fix: no survivability, the text protects the ally); Round E2: and 4 temporary hit points
      });
      twBolt('Fold', { damage: '0.03 * strike' }); // ignores cover, new origin
      twBlast('Fold', { control: '0.05 * enemyDpr' });
      twWard('Fold', { survivability: '$HOY * $DPA * 0.25' }); // teleport 15 ft out of reach as part of the Reaction
      // Round M: the Round F movement cost is gone, so a self-teleport is extra movement again (10 ft about every other round: 1)
      util('Fold (teleport)', '1', 3, '1');
      if (L7) {
        util('Fold deepening (pocket, Investigation)', '1.5', 7);
        util('Fold (20 ft)', '0', 7, '0.5');
      }
      body({ support: '0.1 * $DPA' });
      if (L15) {
        pass(
          'Space apex (three willing creatures)',
          { support: `0.3 * (0.2 * $DPA)`, survivability: '$HOY * $DPA * 0.2' },
          15,
        );
        util('Space apex (reaction Fold)', '0', 15, '0.5');
      }
      if (imp === 'rift' && L10) {
        add({ name: 'Rift', from: 10, per: { damage: 'mod * 0.7' } });
        if (L14) util('Rift body (advantage on initiative)', '0.3', 14); // Needle's +prof to initiative is 0.3
        if (L15)
          pass(
            'Rift apex (advantage on all bolts)',
            { damage: '(min(attacks, 2) - 1) * (hitAdv - hit) * (4.5 + mod)' }, // Round E2: the first two bolt attack rolls
            15,
          );
      }
      if (imp === 'haven' && L10) {
        add({
          name: 'Haven',
          from: 10,
          per: { support: 'prof * $EFF * 0.5', survivability: 'prof * $EFF / 3' },
        });
        if (L14) util('Haven body (breathe anywhere, no forced teleport)', '1', 14);
        if (L15)
          pass('Haven apex (allies cannot be moved or frightened)', { support: '0.1 * $DIS' }, 15);
      }
      break;
    }
    case 'gravitation': {
      add({
        name: 'Gravity Mark',
        ...bonus,
        per: {
          damage: 'floor(mod / 2) + floor(prof / 2)', // Round E2: half the Strength modifier
          survivability: 'hitsTaken / T * prof',
          control: '0.12 * $DIS + 0.04 * enemyDpr', // the first attack roll it makes each round against another creature has disadvantage; Round E2: speed reduced by 10 ft within 10 ft (0.04)
          support: '0.12 * $DISYOU + 6 * 0.75 / 3', // Round E2: one ally gains 6 temporary hit points when you mark
        },
      });
      twBolt('Mass', { control: '0.1 * enemyDpr * hit' }); // Round H: speed halved until the start of your next turn: 0.1
      twBlast('Mass', { damage: 'T * pFail * mod' });
      twWard('Mass', { control: '0.2 * $DIS' }); // marks the attacker
      util('Gravity (lift and pull)', '1');
      if (L7) {
        pass(
          'Gravity Deepening (two marks)',
          { control: '0.15 * $DIS', damage: '0.3 * (floor(mod / 2) + floor(prof / 2))' },
          7,
        );
        util('Gravity Deepening (Athletics, cannot be moved)', '1.5', 7);
      }
      body({ control: '0.15 * enemyDpr' }); // creatures near you at half speed
      if (L15)
        pass(
          'Gravitation apex (three marks, pull)',
          { control: '0.15 * $DIS', damage: '0.3 * (floor(mod / 2) + floor(prof / 2))' },
          15,
        );
      if (imp === 'anchor' && L10) {
        add({
          name: 'Anchor',
          from: 10,
          per: { survivability: '0.2 * $DISYOU', support: '0.2 * $DISYOU' },
        });
        pass('Anchor body (no prone, no fall damage)', { survivability: '0.01 * incoming' }, 14);
        if (L15)
          pass(
            'Anchor apex (the reduction covers allies)',
            { support: '0.5 * prof * min(1, hitsTaken)' },
            15,
          );
      }
      if (imp === 'collapse' && L10) {
        add({
          name: 'Collapse',
          from: 10,
          per: { damage: '(floor(mod / 2) + floor(prof / 2)) / 3' }, // one extra instance once a combat
        });
        pass('Collapse body (ignore bludgeoning resistance)', { damage: '0.02 * action' }, 14);
        if (L15)
          pass(
            'Collapse apex (half to neighbours)',
            {
              damage:
                '0.25 * (T - 1) * (floor(mod / 2) + floor(prof / 2)) + 0.1 * (floor(mod / 2) + floor(prof / 2))',
            },
            15,
          );
      }
      break;
    }
    case 'sound': {
      add({
        name: 'Resonance',
        ...bonus,
        per: {
          damage: `$P1 * (prof + ${L7 ? 'floor(prof / 3)' : '0'})`, // Round F: the extra damage is a flat number, so Crescendo's "maximized" adds nothing
          control: '0.04 * $E', // Round M: a resonating creature's speed is reduced by 5 ft at every level (Round I had levels 5-10 only; the -5 ft row, 0.04)
          support: 'allies * allyPerAttack * (1 / 20 / allyHit)', // Round G: +1 to each ally's first attack roll against the resonating creature (the Unbalancing Bolt convention, 1 / 20 per point)
        },
      });
      twBolt('Pitch', { damage: 'mod + 0.5 * mod * (T - 1)' }); // thunderous shout, no roll
      twBlast('Pitch', { control: '0.1 * enemyDpr * T * pFail' }); // pushed 10 ft
      twWard('Pitch', { damage: 'min(T, 2) * 2 * prof * 0.75' }); // thunder around you, Con save for half
      util('Sound (carry and mimic)', '1.5');
      util('Resonance (know its position)', '1');
      if (L7) util('Sound Deepening (Performance, blindsight 10)', '1.5', 7);
      body({ damage: '$P1 * (mod + floor(prof / 3)) * 0.5' }); // two resonating creatures
      if (imp === 'boom' && L10) {
        add({ name: 'Boom', from: 10, per: { control: '$P1 * pFail * 0.1 * enemyDpr' } }); // Round G: speed halved (0.1, was speed 0 = 0.2)
        if (L15) pass('Boom apex (no reactions)', { control: '$P1 * pFail * 0.05 * enemyDpr' }, 15);
        pass(
          'Boom body (thunder burst on entering)',
          { damage: 'min(T, 2) * prof / 3 * 0.5' }, // Round G: proficiency bonus (was the Elementium level)
          14,
        );
      }
      if (imp === 'echo' && L10) {
        add({ name: 'Echo', from: 10, per: { damage: 'prof * 0.5' } });
        util('Echo body (blindsight 30)', '1', 14);
        if (L15) pass('Echo apex (thunder each turn)', { damage: 'mod * 0.8' }, 15);
      }
      if (imp === 'shatter' && L10) {
        add({
          name: 'Shatter',
          from: 10,
          per: { support: `0.1 * ${AD_ALL}`, damage: '0.05 * action' },
        });
        if (L15) pass('Shatter apex (AC -5)', { support: `0.15 * ${AD_ALL}` }, 15);
      }
      if (imp === 'wake' && L10) {
        util('Wake (reach +60 ft, thunder wake)', '1', 10);
        pass('Wake damage', { damage: 'mod * 0.5' }, 10);
        util('Wake body (+10 ft, run on liquid)', '0', 14, '0.45');
        if (L15) pass('Wake apex', { damage: 'prof * 0.5' }, 15);
      }
      break;
    }
    case 'trickery': {
      const mirage = L >= 15 ? 3 : L >= 7 ? 2 : 1;
      add({
        name: 'Mirage',
        ...bonus,
        per: {
          survivability: `pFail * min(1, ${mirage} / T) * 0.5 * enemyTotal * ${MIRAGE_DIS}`,
          support: `pFail * ${L >= 15 ? 'min(2, allyAttacks)' : '1'} * allyPerAttack * advGain + 0.75 * ceil(prof / 2) / 3`, // Round I: the first Mirage of each combat also gives one ally half PB temporary hit points (0.75 a point, once per combat = a third of the rounds, the Blade Swarm convention)
        },
      });
      twBolt('Cover tracks', {
        survivability: '0.25 * $DISYOU',
        damage: '(hitAdv - hit) * (4.5 + mod) * 0.5',
      }); // invisible
      twBlast('Cover tracks', { control: '0.15 * enemyDpr' });
      twWard('Cover tracks', { survivability: '$HOY * $ONE', control: '$ONE' });
      util('Illusions and deception', '2');
      if (L7) util('Trickery Deepening (Deception, Sleight of Hand)', '2.5', 7);
      body({ damage: '(1 - enemyHit) * prof * min(1, hitsTaken + 1) * 0.5' });
      if (imp === 'mimic' && L10) {
        add({
          name: 'Mimic',
          from: 10,
          per: { damage: `(1 - enemyHit) * pFail * (strike + hit * prof) * ${L15 ? 1.5 : 1}` }, // Round G: a hit deals extra damage equal to the proficiency bonus
        });
        util('Mimic body (mimic voices)', '1', 14);
      }
      if (imp === 'gambit' && L10)
        add({
          name: 'Gambit',
          from: 10,
          lane: 'reaction',
          uses: { per: 'fight', n: L15 ? 2 : 1 },
          per: {
            survivability: '$HOY * $ONE',
            support: 'allies * allyPerAttack * 0.2 * (1 - allyHit)',
          },
        });
      if (imp === 'whisper' && L10) {
        add({ name: 'Whisper', from: 10, per: { control: 'pFail * 0.06 * enemyDpr' } });
        util('Whisper body (telepathy)', '1.5', 14);
        if (L15) pass('Whisper apex (longer charm)', { control: 'pFail * 0.15 * enemyDpr' }, 15);
      }
      if (imp === 'veil' && L10) {
        add({
          name: 'Veil',
          from: 10,
          per: { survivability: '0.3 * $DISYOU', damage: '(hitAdv - hit) * (4.5 + mod) * 0.5' },
        });
        util('Veil body (Stealth)', '1.5', 14);
      }
      break;
    }
  }
  // Stage C3: the Deepening and the Apex of 13 sub-elements add Bend utilities (0.5 each, "Your Bend list also gains: ...")
  const bend = BEND_GIFT[id];
  if (bend) {
    if (L7) util('Deepening Bend utilities', String(0.5 * bend[0]), 7);
    if (L15) util('Apex Bend utilities', String(0.5 * bend[1]), 15);
  }
}

/** Bend utilities the Deepening and the Apex add to the Bend list, by sub-element (masterCalling.json). */
const BEND_GIFT: Record<string, [number, number]> = {
  animal: [2, 2],
  blade: [2, 2],
  war: [2, 2],
  blood: [2, 2],
  plasma: [2, 2],
  ash: [2, 2],
  dragon: [2, 2],
  ice: [1, 1],
  sand: [1, 1],
  glass: [1, 1],
  space: [1, 1],
  gravitation: [1, 1],
  sound: [1, 1],
};

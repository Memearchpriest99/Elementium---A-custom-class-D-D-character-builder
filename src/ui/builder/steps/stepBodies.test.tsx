// @vitest-environment jsdom
// DOM tests of the step bodies of the overhauled builder: Race, Calling, Background, Proficiencies, Equipment, Feats and
// Chakra. Each body is mounted in a harness that keeps the character in state and passes every change through makeLegal.
import { act, createElement, useState, type ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTree } from '../../../core/buildTree';
import { newCharacter, type Character } from '../../../core/character/character';
import { backgroundSummary } from '../../../core/character/backgroundSummary';
import { GLOSSARY } from '../../../core/character/callingBlurb';
import { lookup } from '../../../core/character/derived';
import { chooseSlots } from '../../../core/character/feats';
import { makeLegal } from '../../../core/character/legal';
import { nodeChoiceOptions } from '../../../core/character/nodeChoices';
import { STUDENT_NODE, TOOL_MASTERY_NODE } from '../../../core/character/skills';
import { toolSlots } from '../../../core/character/tools';
import { raceSkillSlots } from '../../../core/character/proficiencies';
import { raceBenefit, raceGroups } from '../../../core/character/raceSummary';
import { useStore } from '../../../state/store';
import { ddChoose, ddOptions, ddValue } from './dropdownTest';
import {
  D,
  byText,
  characterWithChoiceNodes,
  click,
  completeCharacter,
  mountNode,
  unmountAll,
} from '../../../testing/fixtures';
import type { P } from '../fields';
import { BackgroundStep } from './Background';
import { Affinity } from './Calling';
import { Equipment } from './Equipment';
import { FeatsStep } from './Feats';
import { RaceStep } from './Race';
import { SkillsStep } from './Skills';
import { TreeStep } from './Tree';

const TREE = buildTree();
let latest: Character;

function mountStep(Body: ComponentType<P>, start: Character) {
  function Harness() {
    const [c, setC] = useState(start);
    latest = c;
    const set = (fn: (x: Character) => Character) =>
      setC((x) => makeLegal(fn(x), TREE, D).character);
    return createElement(Body, { c, set, d: D, sources: null });
  }
  return mountNode(createElement(Harness));
}

beforeEach(() => {
  localStorage.clear();
  useStore.getState().reset(newCharacter());
});
afterEach(unmountAll);

const cards = (host: HTMLElement, cls: string) => [
  ...host.querySelectorAll<HTMLButtonElement>(`button.${cls}`),
];
const cardNamed = (host: HTMLElement, cls: string, name: string) =>
  cards(host, cls).find((b) => b.querySelector(`.${cls}-name`)?.textContent?.startsWith(name))!;

describe('Race step', () => {
  it('starts with the main race stage only and shows a benefit sentence on each card', () => {
    const host = mountStep(RaceStep, newCharacter());
    expect(host.textContent).toContain('1. Main race');
    expect(host.textContent).not.toContain('2. Subrace');
    const all = cards(host, 'race-card');
    expect(all.length).toBeGreaterThan(5);
    for (const b of all) expect(b.querySelector('.race-card-benefit')?.textContent).toBeTruthy();
  });

  it('cards show the race portrait above a separate scroll-frame stat card, with the silhouette as fallback', () => {
    const host = mountStep(RaceStep, newCharacter());
    const all = cards(host, 'race-card');
    let withImage = 0;
    for (const b of all) {
      const img = b.querySelector<HTMLImageElement>('img.race-card-image');
      const art = b.querySelector('.race-art');
      // exactly one of image or silhouette, never both, never neither
      expect(!!img !== !!art).toBe(true);
      if (img) {
        withImage++;
        expect(img.getAttribute('alt')).toBe('');
      }
      // the stats are a separate card below the portrait, never inside or over it
      const portrait = b.querySelector('.race-card-portrait');
      expect(portrait?.querySelector('img, .race-art')).not.toBeNull();
      const stats = b.querySelector('.race-card-stats');
      expect(portrait?.contains(stats!)).toBe(false);
      expect(
        portrait!.compareDocumentPosition(stats!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(stats?.classList.contains('scroll-frame')).toBe(true);
      expect(stats?.querySelector('.race-card-name')).not.toBeNull();
      expect(stats?.querySelector('.race-card-benefit')).not.toBeNull();
    }
    expect(withImage).toBeGreaterThan(5);
    expect(withImage).toBeLessThanOrEqual(all.length); // every race has a portrait since ticket 19; the silhouette stays as fallback
  });

  const buttonNamed = (host: HTMLElement, text: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent?.startsWith(text))!;

  it('picking a main race turns the page into the subrace choice, with Back and a gated Next', () => {
    const host = mountStep(RaceStep, newCharacter());
    click(cardNamed(host, 'race-card', 'Dwarf'));
    expect(lookup.race(D, latest.raceId)?.raceName).toBe('Dwarf');
    // the main race grid is gone, the subrace page is up, the racial block is still hidden
    expect(host.textContent).toContain('2. Subrace');
    expect(host.textContent).not.toContain('1. Main race');
    expect(host.querySelector('.race-detail')).toBeNull();
    const next = buttonNamed(host, 'Next');
    expect(next.disabled).toBe(true);
    // no subrace looks chosen before the player clicks one
    for (const b of cards(host, 'race-card')) expect(b.getAttribute('aria-pressed')).toBe('false');
    click(cardNamed(host, 'race-card', 'Hill'));
    expect(latest.raceId).toBe('dwarf-hill--phb');
    expect(cardNamed(host, 'race-card', 'Hill').getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.race-detail')).toBeNull();
    expect(next.disabled).toBe(false);
    click(next);
    expect(host.querySelector('.race-title')?.textContent).toContain('Hill');
    expect(host.querySelector('.race-card')).toBeNull();
  });

  it('Back returns from the subrace page to the race choice, and from the block to the subrace page', () => {
    const host = mountStep(RaceStep, newCharacter());
    click(cardNamed(host, 'race-card', 'Dwarf'));
    click(buttonNamed(host, 'Back'));
    expect(host.textContent).toContain('1. Main race');
    click(cardNamed(host, 'race-card', 'Dwarf'));
    click(cardNamed(host, 'race-card', 'Hill'));
    click(buttonNamed(host, 'Next'));
    click(buttonNamed(host, 'Back'));
    expect(host.textContent).toContain('2. Subrace');
    expect(cardNamed(host, 'race-card', 'Hill').getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the benefit sentence of the entry the card stands for', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'dwarf-hill--phb' }));
    click(buttonNamed(host, 'Back'));
    const hill = D.races.find((r) => r.id === 'dwarf-hill--phb')!;
    expect(
      cardNamed(host, 'race-card', 'Hill').querySelector('.race-card-benefit')?.textContent,
    ).toBe(raceBenefit(hill));
  });

  it('covers every racial trait in its own scroll-frame box, short or long', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'dwarf-hill--phb' }));
    const race = D.races.find((r) => r.id === 'dwarf-hill--phb')!;
    const boxes = host.querySelectorAll('.race-traits > .scroll-frame');
    expect(race.traits.length).toBeGreaterThan(1);
    expect(boxes.length).toBe(race.traits.length);
    expect(host.querySelectorAll('.race-traits .section-inline:not(.scroll-frame)').length).toBe(0);
  });

  it('makes racial language choices on one row, with fixed languages locked', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'elf-high--phb' }));
    const row = host.querySelector('.language-row')!;
    const race = D.races.find((r) => r.id === 'elf-high--phb')!;
    const dds = [...row.querySelectorAll<HTMLElement>('.dropdown')];
    const locked = dds.filter((x) => x.classList.contains('dropdown--locked'));
    expect(locked.map((x) => ddValue(x))).toEqual(race.languages.fixed);
    expect(locked.every((x) => (x.querySelector('button') as HTMLButtonElement).disabled)).toBe(
      true,
    );
    const picks = dds.filter((x) => !x.classList.contains('dropdown--locked'));
    expect(picks.length).toBeGreaterThan(0);
    ddChoose(picks[0]!, 'giant');
    expect(latest.languages[0]).toBe('giant');
  });

  it('writes the source next to the race name and stacks size and speed below it', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'dwarf-hill--phb' }));
    const race = D.races.find((r) => r.id === 'dwarf-hill--phb')!;
    expect(host.querySelector('.race-title .race-source')?.textContent).toContain(race.source);
    const lines = [...host.querySelectorAll('.race-stats > div')].map((l) => l.textContent);
    expect(lines[0]).toContain('Size');
    expect(lines[1]).toContain(`${race.speed} ft`);
  });

  it('titles the bonuses "Ability Score Bonuses" and keeps the set and chosen bonus on one line', () => {
    const pick = D.races.find((r) => r.abilityOptions.some((o) => chooseSlots(o).length > 0))!;
    const host = mountStep(RaceStep, newCharacter({ raceId: pick.id }));
    const heads = [...host.querySelectorAll('.race-sub')].map((h) => h.textContent);
    expect(heads).toContain('Ability Score Bonuses');
    expect(heads).not.toContain('Ability scores');
    const line = host.querySelector('.race-bonus-line')!;
    expect(line.textContent).toContain('Bonus');
    expect(line.querySelector('.select, select, button')).not.toBeNull();
  });

  it('racial skill picks are dropdowns side by side, not tickboxes, and keep the saved ids', () => {
    const many = D.races.find((r) => r.id === 'changeling--erlw')!;
    const host = mountStep(
      RaceStep,
      newCharacter({ raceId: many.id, raceSkills: ['deception', 'insight'] }),
    );
    const row = host.querySelector('.skill-dropdowns')!;
    expect(host.querySelector('input[type="checkbox"]')).toBeNull();
    const dds = [...row.querySelectorAll<HTMLElement>('.dropdown')];
    expect(dds).toHaveLength(raceSkillSlots(many).picks);
    expect(ddValue(dds[0]!)).toBe('deception');
    expect(ddValue(dds[1]!)).toBe('insight');
    const other = ddOptions(dds[1]!).find((o) => o.value === 'deception')!;
    expect(other.disabled).toBe(true);
    ddChoose(dds[1]!, 'persuasion');
    expect(latest.raceSkills).toEqual(['deception', 'persuasion']);
  });

  it('a character that already has a race opens on its racial block', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'dwarf-hill--phb' }));
    expect(host.querySelector('.race-title')?.textContent).toContain('Hill');
    expect(host.querySelector('.race-card')).toBeNull();
  });

  it('a race with no subrace goes straight to its racial block', () => {
    const lone = raceGroups(D.races).find((g) => g.subraces.length === 0)!;
    const host = mountStep(RaceStep, newCharacter());
    click(cardNamed(host, 'race-card', lone.name));
    expect(host.querySelector('.race-title')?.textContent).toContain(lone.name);
  });

  it('re-picking the same main race keeps the chosen subrace', () => {
    const host = mountStep(RaceStep, newCharacter({ raceId: 'dwarf-hill--phb' }));
    click(buttonNamed(host, 'Back'));
    click(buttonNamed(host, 'Back'));
    click(cardNamed(host, 'race-card', 'Dwarf'));
    expect(latest.raceId).toBe('dwarf-hill--phb');
    expect(buttonNamed(host, 'Next').disabled).toBe(false);
  });
});

describe('Calling step', () => {
  const page = (host: HTMLElement, label: string) =>
    host.querySelector<HTMLElement>(`section[aria-label="${label}"]`)!;
  const radios = (host: HTMLElement, group: string) => [
    ...host.querySelectorAll<HTMLButtonElement>(
      `[aria-label="${group}"] [role="radio"], [role="radiogroup"][aria-labelledby] [role="radio"]`,
    ),
  ];

  it('has three sub-pages with Back and Continue, only one visible at a time', () => {
    const host = mountStep(Affinity, newCharacter({ level: 3 }));
    const count = () => host.querySelector('.calling-pager-count')?.textContent;
    const shown = () =>
      ['Calling', 'Element', 'Calling choices'].filter((l) => !page(host, l).hidden);
    expect(count()).toBe('1 of 3');
    expect(shown()).toEqual(['Calling']);
    const back = byText(host, 'button', 'Back') as HTMLButtonElement;
    expect(back.disabled).toBe(true);
    click(byText(host, '.calling-pager-nav button', 'Continue'));
    expect(count()).toBe('2 of 3');
    expect(shown()).toEqual(['Element']);
    click(byText(host, '.calling-pager-nav button', 'Continue'));
    expect(count()).toBe('3 of 3');
    expect(shown()).toEqual(['Calling choices']);
    expect(byText(host, '.calling-pager-nav button', 'Continue')).toBeUndefined();
    click(back);
    expect(shown()).toEqual(['Element']);
  });

  it('below level 3 the Element and Choices sub-pages are one page, from level 3 they are two', () => {
    const shown = (host: HTMLElement) =>
      ['Calling', 'Element', 'Calling choices'].filter((l) => !page(host, l).hidden);
    const low = mountStep(Affinity, newCharacter({ level: 2 }));
    expect(low.querySelector('.calling-pager-count')?.textContent).toBe('1 of 2');
    click(byText(low, '.calling-pager-nav button', 'Continue'));
    expect(low.querySelector('.calling-pager-count')?.textContent).toBe('2 of 2');
    expect(shown(low)).toEqual(['Element', 'Calling choices']);
    expect(byText(low, '.calling-pager-nav button', 'Continue')).toBeUndefined();
    const high = mountStep(Affinity, newCharacter({ level: 3 }));
    expect(high.querySelector('.calling-pager-count')?.textContent).toBe('1 of 3');
  });

  it('picking a Calling tile stores it and the blurb shows glossary terms with tooltips', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'master' }));
    click(byText(host, '.calling-tile', 'Weaver'));
    expect(latest.calling).toBe('weaver');
    const term = [...host.querySelectorAll<HTMLElement>('.term-btn')].find((b) =>
      b.textContent?.startsWith('main element'),
    )!;
    const tip = term.parentElement!.querySelector('[role="tooltip"]')!;
    expect(tip.textContent).toBe(GLOSSARY.mainElement.meaning);
    expect(term.getAttribute('aria-describedby')).toBe(tip.id);
    expect(host.querySelectorAll('.calling-blurb .term').length).toBeGreaterThanOrEqual(1);
  });

  it('hovering or focusing a Calling tile does not change the shown blurb until it is clicked', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'master' }));
    const blurb = () => host.querySelector('.calling-blurb')!.textContent;
    const before = blurb();
    const weaver = byText(host, '.calling-tile', 'Weaver')!;
    act(() => {
      weaver.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      weaver.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(blurb()).toBe(before);
    click(weaver);
    expect(blurb()).not.toBe(before);
  });

  it('Calling tiles are colour coded and only the selected one is marked larger', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'master' }));
    const tile = (n: string) => byText(host, '.calling-tile', n)!;
    expect(tile('Master').dataset.calling).toBe('master');
    expect(tile('Weaver').dataset.calling).toBe('weaver');
    expect(tile('Spirit').dataset.calling).toBe('spirit');
    expect(tile('Master').style.getPropertyValue('--tile-color')).not.toBe('');
    expect(tile('Master').classList.contains('picked')).toBe(true);
    expect(tile('Weaver').classList.contains('picked')).toBe(false);
  });

  it('the element hint lists only what the shown Calling can use', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'master' }));
    const tip = [...host.querySelectorAll<HTMLElement>('.term-btn')]
      .find((b) => b.textContent?.startsWith('element'))!
      .parentElement!.querySelector('[role="tooltip"]')!;
    expect(tip.textContent).not.toMatch(/Light|Dark/);
  });

  it('element radios store the choice, and a Weaver cannot pair opposite elements', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'weaver', el1: 'fire', el2: 'wood' }));
    const groups = [...host.querySelectorAll('[role="radiogroup"]')];
    const labelOf = (g: Element) =>
      document.getElementById(g.getAttribute('aria-labelledby')!)?.textContent;
    const first = groups.find((g) => labelOf(g) === 'First element')!;
    const second = groups.find((g) => labelOf(g) === 'Second element')!;
    const val = (g: Element, v: string) =>
      g.querySelector<HTMLButtonElement>(`[role="radio"][data-value="${v}"]`)!;
    expect(val(first, 'fire').getAttribute('aria-checked')).toBe('true');
    // Fire/Water is an opposite pair
    expect(val(second, 'water').disabled).toBe(true);
    expect(val(second, 'wood').disabled).toBe(false);
    click(val(second, 'water'));
    expect(latest.el2).toBe('wood');
    click(val(second, 'earth'));
    expect(latest.el2).toBe('earth');
    expect(val(second, 'earth').getAttribute('aria-checked')).toBe('true');
    click(val(first, 'metal'));
    expect(latest.el1).toBe('metal');
    expect(radios(host, 'x').length).toBeGreaterThan(8);
  });

  it('a Spirit has no base element to pick', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'spirit' }));
    expect(page(host, 'Element').textContent).toContain('no base element to pick');
  });
});

describe('Background step', () => {
  it('lists cards with a summary, and a card stores the background id', () => {
    const host = mountStep(BackgroundStep, newCharacter());
    const acolyte = cardNamed(host, 'bg-card', 'Acolyte');
    const bg = D.backgrounds.find((b) => b.id === 'acolyte--phb')!;
    expect(acolyte.querySelector('.bg-card-summary')?.textContent).toBe(backgroundSummary(bg));
    expect(host.querySelector('.bg-detail-empty')).not.toBeNull();
    click(acolyte);
    expect(latest.backgroundId).toBe('acolyte--phb');
    expect(acolyte.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.bg-detail h3')?.textContent).toBe('Acolyte');
    expect(host.querySelector('.bg-detail')?.textContent).toContain('Insight (Wis)');
    expect(host.querySelector('.bg-detail')?.textContent).toContain('Religion (Int)');
    expect(host.querySelector('.bg-detail')?.classList.contains('scroll-frame')).toBe(true);
    expect(acolyte.classList.contains('scroll-frame')).toBe(true);
    expect(host.querySelector('.bg-intro')?.textContent).toContain('skills, tools and languages');
  });

  it('makes every background choice on the page: skills, tools and languages as dropdowns', () => {
    const host = mountStep(BackgroundStep, newCharacter({ backgroundId: 'acolyte--phb' }));
    const row = host.querySelector('.bg-detail .language-row')!;
    const picks = [...row.querySelectorAll<HTMLElement>('.dropdown:not(.dropdown--locked)')];
    expect(picks).toHaveLength(2);
    ddChoose(picks[0]!, 'giant');
    expect(latest.languages[0]).toBe('giant');
    const folk = mountStep(
      BackgroundStep,
      newCharacter({ backgroundId: 'baldur-s-gate-folk-hero--bgdia' }),
    );
    const tool = folk.querySelector<HTMLElement>('.bg-tools .dropdown:not(.dropdown--locked)')!;
    ddChoose(tool, "smith's tools");
    expect(latest.backgroundTools[0]).toBe("smith's tools");
    const skillBg = D.backgrounds.find((b) => b.skills.any > 0 || b.skills.choose)!;
    const sk = mountStep(BackgroundStep, newCharacter({ backgroundId: skillBg.id }));
    expect(sk.querySelectorAll('.skill-dropdowns .dropdown').length).toBeGreaterThan(0);
    expect(sk.querySelector('.bg-detail input[type="checkbox"]')).toBeNull();
  });

  it('search narrows the cards and reports no match', () => {
    const host = mountStep(BackgroundStep, newCharacter());
    const q = host.querySelector<HTMLInputElement>('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(q, 'zzzz');
      q.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(cards(host, 'bg-card')).toHaveLength(0);
    expect(host.textContent).toContain('No background matches.');
  });
});

describe('Proficiencies step', () => {
  it('shows the race, background and tool choices made elsewhere and edits the same data', () => {
    const many = D.races.find((r) => r.id === 'changeling--erlw')!;
    const toolBg = D.backgrounds.find((b) => toolSlots(b).length > 0)!;
    const c = newCharacter({
      raceId: many.id,
      backgroundId: toolBg.id,
      raceSkills: ['deception', 'insight'],
      backgroundTools: ['dice set'],
    });
    const host = mountStep(SkillsStep, c);
    const skill = host.querySelector('.skill-dropdowns')!;
    const dds = [...skill.querySelectorAll<HTMLElement>('.dropdown')];
    expect(ddValue(dds[0]!)).toBe('deception');
    ddChoose(dds[1]!, 'persuasion');
    expect(latest.raceSkills).toEqual(['deception', 'persuasion']);
    const toolSec = host.querySelector('section[aria-labelledby="prof-tools"]')!;
    const tool = toolSec.querySelector<HTMLElement>('.language-row .dropdown')!;
    expect(ddValue(tool)).toBe(latest.backgroundTools[0] ?? '');
    const pick = ddOptions(tool).find((o) => !o.disabled && o.value && o.value !== ddValue(tool))!;
    ddChoose(tool, pick.value);
    expect(latest.backgroundTools[0]).toBe(pick.value);
  });
  it('shows the Chakra node picks, names the node, and edits the same field as the Chakra page', () => {
    const c = characterWithChoiceNodes();
    const host = mountStep(SkillsStep, c);
    const sec = host.querySelector('section[aria-labelledby="prof-nodes"]')!;
    expect(sec.textContent).toContain('Student of the Elements');
    expect(sec.textContent).toContain('Tool Mastery');
    const dd = sec.querySelector<HTMLElement>('.dropdown')!;
    const opt = ddOptions(dd).find((o) => o.value)!;
    ddChoose(dd, opt.value);
    expect(latest.nodePicks[STUDENT_NODE]).toBe(opt.value);
    const skills = locked(host, 'prof-skills').find((l) =>
      l.querySelector('[role="tooltip"]')?.textContent?.includes('Student of the Elements'),
    );
    expect(skills).toBeTruthy();
  });
  const locked = (host: HTMLElement, section: string) => [
    ...host.querySelectorAll(`section[aria-labelledby="${section}"] .prof-locked`),
  ];

  it('lists automatic proficiencies as locked entries with an asterisk and a source tooltip', () => {
    const c = newCharacter({
      raceId: 'dragonborn--phb',
      backgroundId: 'acolyte--phb',
      calling: 'master',
      el1: 'fire',
      mainElement: 'fire',
    });
    const host = mountStep(SkillsStep, c);
    const race = lookup.race(D, 'dragonborn--phb')!;
    const langs = locked(host, 'prof-languages');
    const draconic = langs.find((l) => l.querySelector('.prof-name')?.textContent === 'Draconic')!;
    expect(draconic).toBeTruthy();
    expect(draconic.querySelector('.prof-star')?.textContent).toBe('*');
    expect(draconic.querySelector('[role="tooltip"]')?.textContent).toBe(
      `Draconic — from ${race.name}`,
    );
    const insight = locked(host, 'prof-skills').find(
      (l) => l.querySelector('.prof-name')?.textContent === 'Insight',
    )!;
    expect(insight.querySelector('[role="tooltip"]')?.textContent).toBe('Insight — from Acolyte');
    const saves = locked(host, 'prof-saves');
    expect(saves[0]?.querySelector('[role="tooltip"]')?.textContent).toContain('Elementium class');
    // locked entries are not form controls
    expect(draconic.querySelector('input, select')).toBeNull();
    expect(draconic.querySelector('button')?.getAttribute('aria-describedby')).toBe(
      draconic.querySelector('[role="tooltip"]')?.id,
    );
  });

  it('shows a per-category counter that follows the picks', () => {
    const c = completeCharacter();
    const base = { ...c, classSkills: [], languages: [null, null], saveChoice: null };
    const host = mountStep(SkillsStep, base);
    const count = (section: string) =>
      host.querySelector(`section[aria-labelledby="${section}"] .prof-count`)?.textContent;
    expect(count('prof-skills')).toBe(`Choose ${D.cls.skillPicks} — 0 picked`);
    expect(count('prof-saves')).toBe('Choose 1 — 0 picked');
    expect(count('prof-languages')).toBe('Choose 2 — 0 picked');
    expect(count('prof-armor')).toBeUndefined();

    const done = mountStep(SkillsStep, completeCharacter());
    const countOf = (section: string) =>
      done.querySelector(`section[aria-labelledby="${section}"] .prof-count`)?.textContent;
    expect(countOf('prof-skills')).toBe(`Choose ${D.cls.skillPicks} — ${D.cls.skillPicks} picked`);
    expect(countOf('prof-saves')).toBe('Choose 1 — 1 picked');
    expect(countOf('prof-languages')).toBe('Choose 2 — 2 picked');
  });
});

describe('Equipment step', () => {
  it('the selects store the option index, and weapon groups ask which weapon', () => {
    const host = mountStep(Equipment, completeCharacter());
    const selects = [...host.querySelectorAll('.equip-choice')].map((g) =>
      g.querySelector('.dropdown')!,
    );
    const idx = selects.findIndex((s) =>
      ddOptions(s).some((o) => o.value !== '' && !o.disabled && o.value !== ddValue(s)),
    );
    expect(idx).toBeGreaterThanOrEqual(0);
    const select = selects[idx]!;
    const target = ddOptions(select).find(
      (o) => o.value !== '' && !o.disabled && o.value !== ddValue(select),
    )!;
    ddChoose(select, target.value);
    expect(latest.equipment[idx]).toBe(Number(target.value));
    expect(typeof latest.equipment[idx]).toBe('number');
  });

  it('disables options the character is not proficient in and says why', () => {
    const host = mountStep(Equipment, completeCharacter());
    const disabled = [...host.querySelectorAll('.equip-choice .dropdown')].flatMap((d) =>
      ddOptions(d).filter((o) => o.disabled),
    );
    expect(disabled.length).toBeGreaterThan(0);
    expect(disabled[0]!.label).toMatch(/\(.+\)/);
  });

  it('shows the fixed background equipment as a locked section', () => {
    const host = mountStep(Equipment, completeCharacter());
    const fixed = host.querySelector('.equip-fixed')!;
    expect(fixed.getAttribute('aria-label')).toBe('Fixed equipment from your background');
    expect(fixed.querySelector('.equip-lock')).not.toBeNull();
    expect(fixed.querySelector('h3')?.textContent).toBe('From your background: Acolyte');
    expect(fixed.textContent).not.toContain('Not a choice');
    expect(fixed.querySelectorAll('li').length).toBeGreaterThan(0);
    expect(fixed.querySelector('select')).toBeNull();
  });

  it('asks for a background before it can list fixed equipment', () => {
    const host = mountStep(Equipment, newCharacter());
    expect(host.querySelector('.equip-fixed')?.textContent).toContain(
      'Choose a background to see its fixed equipment.',
    );
  });
});

describe('Feats & ASI step', () => {
  it('names the race as the cause of the feat pick', () => {
    const host = mountStep(FeatsStep, newCharacter({ raceId: 'human-variant--phb' }));
    const banner = host.querySelector('.feat-banner')!;
    expect(banner.getAttribute('role')).toBe('note');
    expect(banner.textContent).toBe(
      `Your race (${lookup.race(D, 'human-variant--phb')!.name}) grants a feat.`,
    );
    expect(host.querySelector('.feat-hint')).toBeNull();
  });

  it('shows the ASI hint, not the race banner, once an ASI level is reached', () => {
    const host = mountStep(FeatsStep, newCharacter({ level: 4, raceId: 'dwarf-hill--phb' }));
    expect(host.querySelector('.feat-banner')).toBeNull();
    expect(host.querySelector('.feat-hint')?.textContent).toContain('Ability Score Improvements');
    expect(host.textContent).toContain('Level 4: unlocked');
  });
});

describe('Chakra step', () => {
  const taken = ['start', 'inner-r1-00', 'inner-r2-00'];
  const mountTree = (c: Character) => {
    useStore.getState().reset(c);
    return mountStep(TreeStep, c);
  };

  it('shows the glow and edit mode while points are unspent', () => {
    const host = mountTree(newCharacter({ level: 4, taken: ['start'] }));
    expect(host.querySelector('section.chakra-glow')).not.toBeNull();
    expect(host.querySelector('.edit-mode')?.textContent).toMatch(
      /^Edit mode: \d+ chakra points? to assign$/,
    );
  });

  it('shows neither when no point is left to assign', () => {
    const host = mountTree(newCharacter({ level: 1, taken: ['start'] }));
    expect(host.textContent).toMatch(/points: 0 unspent of 0/);
    expect(host.querySelector('.chakra-glow')).toBeNull();
    expect(host.querySelector('.edit-mode')).toBeNull();
  });

  it('Reset asks first, Cancel keeps the nodes, Yes returns them but keeps the start node', () => {
    const host = mountTree(newCharacter({ level: 8, taken }));
    const reset = byText(host, 'button', 'Reset chakra') as HTMLButtonElement;
    expect(reset.disabled).toBe(false);
    click(reset);
    const ask = host.querySelector('[role="alertdialog"]')!;
    expect(ask.textContent).toContain('Return 2 taken nodes to the pool');
    click(byText(ask, 'button', 'Cancel'));
    expect(host.querySelector('[role="alertdialog"]')).toBeNull();
    expect(useStore.getState().character.taken).toEqual(taken);

    click(byText(host, 'button', 'Reset chakra'));
    click(byText(host, 'button', 'Yes, reset chakra'));
    expect(useStore.getState().character.taken).toEqual(['start']);
    expect(useStore.getState().message).toContain('2 nodes returned');
  });

  it('Reset is disabled while only the start node is taken', () => {
    const host = mountTree(newCharacter({ level: 4, taken: ['start'] }));
    expect((byText(host, 'button', 'Reset chakra') as HTMLButtonElement).disabled).toBe(true);
  });

  it('adds a pick box for Student of the Elements, and removes it with the node', () => {
    const host = mountTree(newCharacter({ level: 8, taken: [...taken, STUDENT_NODE] }));
    const box = host.querySelector<HTMLElement>('.node-pick-box')!;
    expect(box.textContent).toContain('Student of the Elements');
    expect(ddOptions(box).length).toBeGreaterThan(3);
    ddChoose(box, 'arcana');
    expect(latest.nodePicks[STUDENT_NODE]).toBe('arcana');
    unmountAll();
    const without = mountTree(newCharacter({ level: 8, taken }));
    expect(without.querySelector('.node-pick-box')).toBeNull();
  });

  it('Tool Mastery box lists only proficiencies the character has', () => {
    const c = newCharacter({
      level: 8,
      taken: [...taken, TOOL_MASTERY_NODE],
      classSkills: ['insight'],
    });
    const host = mountTree(c);
    const box = host.querySelector<HTMLElement>('.node-pick-box')!;
    const have = new Set(nodeChoiceOptions(c, D, TOOL_MASTERY_NODE).map((o) => o.id));
    const listed = ddOptions(box)
      .map((o) => o.value)
      .filter(Boolean);
    expect(listed).toContain('insight');
    expect(listed.sort()).toEqual([...have].sort());
    expect(listed).not.toContain('arcana');
  });

  it('Level up raises the level through the store', () => {
    const host = mountTree(newCharacter({ level: 4, taken: ['start'] }));
    click(byText(host, 'button', 'Level up'));
    expect(useStore.getState().character.level).toBe(5);
  });
});

describe('Calling step Bending bolts', () => {
  it('shows the bolts or Bends per Action the sheet shows, 1 below level 5', () => {
    const host = mountStep(Affinity, newCharacter({ calling: 'master', el1: 'fire', level: 1 }));
    expect(host.textContent).toContain('Bolts or Bends per Action: 1');
  });
  it('shows 3 from level 5 and 4 from level 11, with the Advanced Bend only from level 11', () => {
    const at5 = mountStep(Affinity, newCharacter({ calling: 'master', el1: 'fire', level: 5 }));
    expect(at5.textContent).toContain('Bolts or Bends per Action: 3');
    unmountAll();
    const at10 = mountStep(Affinity, newCharacter({ calling: 'master', el1: 'fire', level: 10 }));
    expect(at10.textContent).not.toContain('Advanced Bend (level 11)');
    unmountAll();
    const at11 = mountStep(Affinity, newCharacter({ calling: 'master', el1: 'fire', level: 11 }));
    expect(at11.textContent).toContain('Bolts or Bends per Action: 4');
    expect(at11.textContent).toContain('Advanced Bend (level 11)');
  });
});

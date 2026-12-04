// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../data';
import { newCharacter } from '../core/character/character';
import { weaverMixes } from '../core/character/callingWeaver';
import { Affinity, WeaverCalling } from './builder/steps/Calling';

const D = loadGameData();
const html = (level: number) => {
  const c = newCharacter({
    calling: 'weaver',
    el1: 'fire',
    el2: 'earth',
    mainElement: 'fire',
    level,
  });
  return {
    c,
    out: renderToStaticMarkup(createElement(WeaverCalling, { c, d: D, set: () => undefined })),
  };
};

describe('WeaverCalling', () => {
  it('renders nothing below level 3', () => expect(html(2).out).toBe(''));
  it("L3: Weave rules and the pair's two cards, no Deepening or Binding yet", () => {
    const { c, out } = html(3);
    for (const m of weaverMixes(c, D)) expect(out).toContain(m.name);
    expect(out).toContain('Combo');
    expect(out).toContain('Focus');
    expect(out).not.toContain('Deepening (');
    expect(out).not.toContain('Binding (');
  });
  it('L10: Deepening and Binding headings appear', () => {
    const { c, out } = html(10);
    for (const m of weaverMixes(c, D)) expect(out).toContain(m.name);
    expect(out).toContain('Deepening (level');
    expect(out).toContain('Binding (level 10)');
  });
  it('L15: third Deepening slot appears', () => {
    const { out } = html(15);
    expect(out).toContain('one more, either element');
  });
});

describe('One with the Element (level 18)', () => {
  const render = (over: Parameters<typeof newCharacter>[0]) =>
    renderToStaticMarkup(
      createElement(Affinity, {
        c: newCharacter({ level: 18, ...over }),
        set: () => undefined,
        d: D,
        sources: [],
      } as never),
    );
  it('turns the Elemental Resistance type into the immunity', () => {
    const out = render({
      calling: 'master',
      el1: 'earth',
      mainElement: 'earth',
      resistanceType: 'slashing',
    });
    expect(out).toContain('your resistance becomes immunity');
    expect(out).toContain('<b>slashing</b>');
  });
  it('asks for the resistance type first when it is a choice', () => {
    const out = render({ calling: 'weaver', el1: 'wood', el2: 'fire', mainElement: 'wood' });
    expect(out).toContain('choose your Elemental Resistance type');
  });
});

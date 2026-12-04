// @vitest-environment jsdom
import { act, createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Detail } from './play/PlayParts';
import { Help } from './Help';
import { Text } from './builder/fields';
import { mountNode, unmountAll } from '../testing/fixtures';

afterEach(unmountAll);

describe('keywords are colour-coded across in-app copy', () => {
  it('builder Text and Help', () => {
    const t = mountNode(createElement(Text, { children: 'A Weaver of Fire.' }));
    expect(t.querySelector('.kw-weaver')?.textContent).toBe('Weaver');
    expect(t.querySelector('.kw-fire')?.textContent).toBe('Fire');
    const h = mountNode(createElement(Help, { children: 'Dark and Spirit' }));
    expect(h.querySelector('.kw-dark')).not.toBeNull();
    expect(h.querySelector('.kw-spirit')).not.toBeNull();
  });
  it('play-screen details', () => {
    const d = mountNode(createElement(Detail, { title: 'x', text: 'Master of Water' }));
    expect(d.querySelector('.kw-master')).not.toBeNull();
    expect(d.querySelector('.kw-water')).not.toBeNull();
    void act;
  });
});

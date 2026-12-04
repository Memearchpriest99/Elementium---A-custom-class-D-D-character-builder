// @vitest-environment jsdom
// Sky is the only on-screen theme: no theme toggle on the Chakra step, and the sky sits behind every screen, the sheet included.
import { createElement } from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountNode, unmountAll } from '../testing/fixtures';

vi.mock('../platform/files', () => ({
  saveFile: vi.fn(),
  saveFilePath: vi.fn(),
  openTextFilePath: vi.fn(),
  askYesNo: vi.fn(),
  writeBytes: vi.fn(),
  openTextFile: vi.fn(),
  quitApp: vi.fn(),
  interceptWindowClose: vi.fn(async () => () => {}),
  toggleFullscreen: vi.fn(),
  JSON_FILE: { name: 'c', extensions: ['json'] },
  SVG_FILE: { name: 's', extensions: ['svg'] },
  PDF_FILE: { name: 'p', extensions: ['pdf'] },
}));
vi.mock('./Starfield', () => ({ Starfield: () => createElement('canvas', { className: 'sky' }) }));
vi.mock('./Music', () => ({ Music: () => null }));
vi.mock('./TreeSvg', () => ({ TreeSvg: () => createElement('svg') }));

import { useStore } from '../state/store';
import { newCharacter } from '../core/character/character';
import { App } from './App';

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
);

afterEach(() => unmountAll());

describe('Chakra lock at level 1', () => {
  const open = (level: number) => {
    act(() => {
      useStore.getState().reset(newCharacter({ level }));
      useStore.setState({ screen: 'build', step: 'tree' });
    });
    return mountNode(createElement(App));
  };
  it('darkens the page, says Locked and makes it untouchable at level 1', () => {
    const root = open(1);
    const lock = root.querySelector('.chakra-locked');
    expect(lock).not.toBeNull();
    expect(lock?.textContent).toBe('Locked');
    expect(root.querySelector('.chakra-step')?.closest('[inert]')).not.toBeNull();
  });
  it('unlocks at level 2', () => {
    const root = open(2);
    expect(root.querySelector('.chakra-locked')).toBeNull();
    expect(root.querySelector('[inert]')).toBeNull();
  });
});

describe('App theme', () => {
  it('has no theme toggle on the Chakra step', () => {
    act(() => useStore.setState({ screen: 'build', step: 'tree' }));
    const root = mountNode(createElement(App));
    const labels = [...root.querySelectorAll('button')].map((b) => b.textContent ?? '');
    expect(labels.some((t) => /theme/i.test(t))).toBe(false);
    expect(document.querySelector('canvas.sky')).not.toBeNull();
  });
  it('shows the sky behind the character sheet', () => {
    act(() => useStore.setState({ screen: 'play', step: 'sheet' }));
    mountNode(createElement(App));
    expect(document.querySelector('canvas.sky')).not.toBeNull();
    expect(document.body.className).toBe('');
  });
});

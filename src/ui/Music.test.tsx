// @vitest-environment jsdom
// The music player walks the whole shuffled list: a finished track starts the next one, with or without the cross-fade.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Music } from './Music';

vi.mock('../platform/music', () => ({
  listMusic: () => Promise.resolve(['C:/bgm/A.mp3', 'C:/bgm/B.mp3', 'C:/bgm/C.mp3']),
  musicSrc: (p: string) => 'asset://' + p,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const playing = new Set<HTMLAudioElement>();
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.999999); // shuffle keeps the order A, B, C
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    playing.add(this as HTMLAudioElement);
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    playing.delete(this as HTMLAudioElement);
  });
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  playing.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function mount() {
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root.render(createElement(Music));
    await Promise.resolve();
  });
  const audios = [...document.querySelectorAll('audio')] as HTMLAudioElement[];
  const live = () => audios.find((a) => playing.has(a) && a.volume > 0 && a.src !== '')!;
  const title = () => document.querySelector('.title')!.textContent;
  return { audios, live, title };
}
const fire = (el: HTMLElement, type: string) => act(() => void el.dispatchEvent(new Event(type)));
const setTime = (a: HTMLAudioElement, duration: number, currentTime: number) => {
  Object.defineProperty(a, 'duration', { value: duration, configurable: true });
  Object.defineProperty(a, 'currentTime', {
    value: currentTime,
    configurable: true,
    writable: true,
  });
};
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const click = (label: string) =>
  act(() => void (document.querySelector(`[aria-label="${label}"]`) as HTMLElement).click());

describe('Music', () => {
  it('starts the first track', async () => {
    const m = await mount();
    expect(m.title()).toBe('A');
    expect(m.live().src).toContain('A.mp3');
  });

  it('plays the next track when one ends without a cross-fade', async () => {
    const m = await mount();
    const a = m.live();
    fire(a, 'ended');
    expect(m.title()).toBe('B');
    expect(m.live().src).toContain('B.mp3');
    expect(m.live().volume).toBe(1);
  });

  it('cross-fades into the next track near the end, and keeps going afterwards', async () => {
    const m = await mount();
    const a = m.live();
    setTime(a, 100, 97);
    fire(a, 'timeupdate');
    expect(m.title()).toBe('B');
    advance(6000);
    const b = m.live();
    expect(b).not.toBe(a);
    expect(b.volume).toBe(1);
    expect(playing.has(a)).toBe(false);
    // the second hand-over works too
    setTime(b, 100, 97);
    fire(b, 'timeupdate');
    advance(6000);
    expect(m.title()).toBe('C');
    expect(m.live().src).toContain('C.mp3');
  });

  it('still advances when the cross-fade never finishes (animation frames paused in the background)', async () => {
    const m = await mount();
    const a = m.live();
    setTime(a, 100, 97);
    fire(a, 'timeupdate');
    const b = m.audios.find((x) => x !== a)!;
    setTime(b, 3, 2.9);
    fire(b, 'ended'); // track B ends before its fade-in finished
    expect(m.title()).toBe('C');
  });

  it('loops back to the first track after the last', async () => {
    const m = await mount();
    fire(m.live(), 'ended');
    fire(m.live(), 'ended');
    fire(m.live(), 'ended');
    expect(m.title()).toBe('A');
  });

  it('stays paused when paused and the next button still works', async () => {
    const m = await mount();
    click('Pause');
    expect(playing.size).toBe(0);
    click('Next song');
    advance(3000);
    expect(m.title()).toBe('B');
    expect(playing.size).toBe(0);
    click('Resume');
    expect(playing.size).toBe(1);
    click('Next song');
    advance(3000);
    expect(m.title()).toBe('C');
    expect(m.live().src).toContain('C.mp3');
  });
});

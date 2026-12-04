// @vitest-environment jsdom
// DOM tests of the builder's collapsible section: closed by default, opened by the switch, opened one at a time, and it
// shows the summary of the rules text it is given by id.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { summaryFor } from '../../data/summaries';
import { usePrefs } from '../../state/prefs';
import { Section } from './Section';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
function mount(node: ReturnType<typeof createElement>) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return host;
}

beforeEach(() => {
  usePrefs.setState({ explain: false, opened: [], introDone: true });
});
afterEach(() => {
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = '';
});

const LONG = 'A rule that is clearly longer than sixty characters, so it keeps its disclosure.';
/** a committed entry whose summary exists: Chi is long rules text with a summary in summaries.json */
const RULE = 'class:chi';

describe('Section', () => {
  it('has a committed summary to show for the rule used below', () => {
    expect(summaryFor(RULE)).toBeTruthy();
  });

  it('starts closed', () => {
    const host = mount(
      createElement(
        Section,
        { kind: 'chi', heading: 'Chi (level 2)', rule: null, rules: LONG },
        'body',
      ),
    );
    const d = host.querySelector('details')!;
    expect(d.open).toBe(false);
    expect(d.querySelector('summary')!.textContent).toBe('Chi (level 2)');
  });

  it('opens every section while "Show explanations" is on, and closes them again when it is off', () => {
    const host = mount(
      createElement(Section, { kind: 'chi', heading: 'Chi', rule: null, rules: LONG }, 'body'),
    );
    act(() => usePrefs.setState({ explain: true }));
    expect(host.querySelector('details')!.open).toBe(true);
    act(() => usePrefs.setState({ explain: false }));
    expect(host.querySelector('details')!.open).toBe(false);
  });

  it('opens only the section the user opens by hand, not its neighbours of the same kind', () => {
    const host = mount(
      createElement(
        'div',
        null,
        createElement(Section, { kind: 'weaver-mix', heading: 'Mix A', rule: null }, 'body A'),
        createElement(Section, { kind: 'weaver-mix', heading: 'Mix B', rule: null }, 'body B'),
      ),
    );
    const [a, b] = Array.from(host.querySelectorAll('details'));
    a!.open = true;
    act(() => {
      a!.dispatchEvent(new Event('toggle'));
    });
    expect(a!.open).toBe(true);
    expect(b!.open).toBe(false);
    expect(usePrefs.getState().opened).toEqual([]);
  });

  it('shows rules text of 60 characters or fewer in full, with no disclosure', () => {
    const host = mount(
      createElement(
        Section,
        {
          kind: 'chi',
          heading: 'Short feature',
          rule: null,
          rules: 'Gain one chi per short rest.',
        },
        'Gain one chi per short rest.',
      ),
    );
    expect(host.querySelector('details')).toBeNull();
    expect(host.textContent).toContain('Short feature');
    expect(host.textContent).toContain('Gain one chi per short rest.');
  });

  it('shows the summary of its rule under the heading, with the full text inside', () => {
    const host = mount(
      createElement(
        Section,
        { kind: 'chi', heading: 'Chi (level 2)', rule: RULE, rules: LONG },
        'full body',
      ),
    );
    const sum = host.querySelector('summary')!;
    expect(sum.textContent).toContain('Chi (level 2)');
    expect(sum.textContent).toContain(summaryFor(RULE)!);
    expect(host.querySelector('details')!.textContent).toContain('full body');
  });

  it('shows the heading alone when there is no rule (app copy, or a clipped text)', () => {
    const host = mount(
      createElement(
        Section,
        { kind: 'chi', heading: 'Chi (level 2)', rule: null, rules: LONG },
        'full body',
      ),
    );
    expect(host.querySelector('.section-summary')).toBeNull();
    expect(host.querySelector('summary')!.textContent).toBe('Chi (level 2)');
  });

  it('a fixed open state is the starting state, and the user can still change it', () => {
    const host = mount(
      createElement(
        Section,
        { kind: 'chakra-feature', heading: 'Newest', rule: null, rules: LONG, open: true },
        'body',
      ),
    );
    const d = host.querySelector('details')!;
    expect(d.open).toBe(true);
    d.open = false;
    act(() => {
      d.dispatchEvent(new Event('toggle'));
    });
    expect(d.open).toBe(false);
  });
});

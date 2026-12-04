import { describe, expect, it, vi } from 'vitest';
import { loadCharacter, newCharacter } from '../../core/character/character';
import { LOAD_CONFIRM_MESSAGE, isPristine, loadWithConfirm } from './loadFile';

const changed = () => newCharacter({ name: 'Aang' });
const setup = (current = changed(), text: string | null = '{"file":1}', ok = true) => {
  const calls: string[] = [];
  const open = vi.fn(async () => {
    calls.push('open');
    return text;
  });
  const confirm = vi.fn(() => {
    calls.push('confirm');
    return ok;
  });
  const importJson = vi.fn();
  return { calls, open, confirm, importJson, current };
};

describe('loadWithConfirm', () => {
  it('cancelled dialog: no confirm, no import', async () => {
    const d = setup(changed(), null);
    expect(await loadWithConfirm(d)).toBe('cancelled');
    expect(d.confirm).not.toHaveBeenCalled();
    expect(d.importJson).not.toHaveBeenCalled();
  });
  it('changed + declined: confirm once with the message, nothing loaded', async () => {
    const d = setup(changed(), '{"file":1}', false);
    expect(await loadWithConfirm(d)).toBe('declined');
    expect(d.confirm).toHaveBeenCalledTimes(1);
    expect(d.confirm).toHaveBeenCalledWith(LOAD_CONFIRM_MESSAGE);
    expect(LOAD_CONFIRM_MESSAGE).toBe(
      'Load this file? The current character will be replaced; unsaved changes are lost.',
    );
    expect(d.importJson).not.toHaveBeenCalled();
  });
  it('changed + accepted: imports the file text', async () => {
    const d = setup();
    expect(await loadWithConfirm(d)).toBe('loaded');
    expect(d.importJson).toHaveBeenCalledWith('{"file":1}');
  });
  it('pristine: no confirm, imports', async () => {
    const d = setup(newCharacter());
    expect(await loadWithConfirm(d)).toBe('loaded');
    expect(d.confirm).not.toHaveBeenCalled();
    expect(d.importJson).toHaveBeenCalledWith('{"file":1}');
  });
  it('opens the dialog before confirming', async () => {
    const d = setup();
    await loadWithConfirm(d);
    expect(d.calls).toEqual(['open', 'confirm']);
  });
});

describe('isPristine', () => {
  it('true for a new character and a round-tripped one', () => {
    expect(isPristine(newCharacter())).toBe(true);
    const rt = loadCharacter(JSON.parse(JSON.stringify(newCharacter())));
    expect(rt && isPristine(rt)).toBe(true);
  });
  it('false after changing name, level or a pick', () => {
    expect(isPristine(newCharacter({ name: 'x' }))).toBe(false);
    expect(isPristine(newCharacter({ level: 2 }))).toBe(false);
    expect(isPristine(newCharacter({ taken: ['start', 'n1'] }))).toBe(false);
    expect(isPristine(newCharacter({ raceId: 'human' }))).toBe(false);
    expect(isPristine(newCharacter({ equipment: [0] }))).toBe(false);
  });
});

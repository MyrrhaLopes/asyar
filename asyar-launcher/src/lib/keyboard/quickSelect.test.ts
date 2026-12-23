// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activateQuickSelectTarget,
  findQuickSelectTargets,
  quickSelectDigit,
} from './quickSelect.svelte';

function addRows(container: HTMLElement, cls: string, tops: number[]): HTMLElement[] {
  return tops.map((top) => {
    const el = document.createElement('button');
    el.className = cls;
    el.getBoundingClientRect = () =>
      ({ top, bottom: top + 40, height: 40, width: 300, left: 0, right: 300 }) as DOMRect;
    container.appendChild(el);
    return el;
  });
}

describe('quickSelect', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('parses Mod+1…9 by code and ignores Alt/Shift chords', () => {
    const ev = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);
    expect(quickSelectDigit(ev({ key: '4', code: 'Digit4', ctrlKey: true }))).toBe(4);
    expect(quickSelectDigit(ev({ key: '4', code: 'Numpad4', ctrlKey: true }))).toBe(4);
    expect(quickSelectDigit(ev({ key: '0', code: 'Digit0', ctrlKey: true }))).toBeNull();
    expect(quickSelectDigit(ev({ key: '4', code: 'Digit4' }))).toBeNull();
    expect(
      quickSelectDigit(ev({ key: '$', code: 'Digit4', ctrlKey: true, shiftKey: true })),
    ).toBeNull();
  });

  it('numbers visible rows top to bottom, at most nine', () => {
    const rows = addRows(document.body, 'result-item', [
      500,
      100,
      300,
      ...Array.from({ length: 9 }, (_, i) => 540 + i * 10),
    ]);
    const targets = findQuickSelectTargets();
    expect(targets).toHaveLength(9);
    expect(targets.slice(0, 3)).toEqual([rows[1], rows[2], rows[0]]);
  });

  it('skips rows that are not rendered or are scrolled out of the window', () => {
    const [hidden, visible, below] = addRows(document.body, 'result-item', [0, 100, 5000]);
    hidden.getBoundingClientRect = () =>
      ({ top: 0, bottom: 0, height: 0, width: 0, left: 0, right: 0 }) as DOMRect;
    expect(findQuickSelectTargets()).toEqual([visible]);
    expect(below).toBeTruthy();
  });

  it('prefers the open action panel over the list behind it', () => {
    addRows(document.body, 'result-item', [100, 140]);
    const panel = document.createElement('div');
    panel.className = 'action-popup';
    panel.getBoundingClientRect = () =>
      ({ top: 0, bottom: 400, height: 400, width: 300, left: 0, right: 300 }) as DOMRect;
    document.body.appendChild(panel);
    const actions = addRows(panel, 'result-item', [200, 240]);
    expect(findQuickSelectTargets()).toEqual(actions);
  });

  it('activates a target by clicking it', () => {
    const [first] = addRows(document.body, 'result-item', [100]);
    const click = vi.spyOn(first, 'click');
    expect(activateQuickSelectTarget(1)).toBe(true);
    expect(click).toHaveBeenCalledTimes(1);
    expect(activateQuickSelectTarget(2)).toBe(false);
  });
});

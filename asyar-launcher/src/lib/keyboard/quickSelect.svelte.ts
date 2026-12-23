/**
 * Quick select: hold the platform modifier (Ctrl, or ⌘ on macOS) to see a
 * number on each of the first nine visible rows of whichever list is in front,
 * then press Mod+1…9 to activate that row. Activation is a click on the row
 * element, so a row behaves exactly as it does for the mouse.
 *
 * The "list in front" is resolved from the DOM rather than threaded through
 * every list component: the searchbar accessory popover wins, then the action
 * panel, then any visible launcher row (root results and built-in views).
 * Tier 2 extension views render inside an iframe the host cannot see into, so
 * for those the keys are forwarded and the extension draws its own numbers.
 */
import { getHostPlatform } from './hostPlatform';

export const quickSelect = $state({ held: false });

const MAX_TARGETS = 9;
const ROW_SELECTOR = '.result-item, .list-row';

export function isQuickSelectModifier(event: KeyboardEvent): boolean {
  return getHostPlatform() === 'macos' ? event.metaKey : event.ctrlKey;
}

/** True for the bare modifier key itself (Control, or Meta on macOS). */
export function isQuickSelectModifierKey(key: string): boolean {
  return getHostPlatform() === 'macos' ? key === 'Meta' : key === 'Control';
}

/** `1`…`9` for Mod+digit (no Alt/Shift), else `null`. Uses `code` so it is layout-independent. */
export function quickSelectDigit(event: KeyboardEvent): number | null {
  if (!isQuickSelectModifier(event) || event.altKey || event.shiftKey) return null;
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(event.code ?? '');
  if (m) return Number(m[1]);
  return /^[1-9]$/.test(event.key) ? Number(event.key) : null;
}

function isRendered(el: HTMLElement): boolean {
  if (el.closest('[inert], [aria-hidden="true"]')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function scrollParent(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p && p !== document.body) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
    p = p.parentElement;
  }
  return null;
}

/** Rows whose vertical middle is inside their scroll container and the window. */
function visibleRows(rows: HTMLElement[]): HTMLElement[] {
  return rows
    .filter((el) => {
      if (!isRendered(el)) return false;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      const sp = scrollParent(el);
      const top = sp ? Math.max(0, sp.getBoundingClientRect().top) : 0;
      const bottom = sp
        ? Math.min(window.innerHeight, sp.getBoundingClientRect().bottom)
        : window.innerHeight;
      return mid > top && mid < bottom;
    })
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
}

/** The rows Mod+1…9 address right now, in on-screen order. */
export function findQuickSelectTargets(): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const popover = document.querySelector<HTMLElement>('.accessory-popover');
  if (popover && isRendered(popover)) {
    return visibleRows(
      Array.from(popover.querySelectorAll<HTMLElement>('.accessory-option')),
    ).slice(0, MAX_TARGETS);
  }
  const panel = document.querySelector<HTMLElement>('.action-popup');
  if (panel && isRendered(panel)) {
    return visibleRows(Array.from(panel.querySelectorAll<HTMLElement>('.result-item'))).slice(
      0,
      MAX_TARGETS,
    );
  }
  const rows = Array.from(document.querySelectorAll<HTMLElement>(ROW_SELECTOR)).filter(
    (el) => !el.closest('.action-popup, .accessory-popover, .settings-preview'),
  );
  return visibleRows(rows).slice(0, MAX_TARGETS);
}

/** Activate the nth (1-based) target. Returns false when there is no such row. */
export function activateQuickSelectTarget(n: number): boolean {
  const el = findQuickSelectTargets()[n - 1];
  if (!el) return false;
  el.click();
  return true;
}

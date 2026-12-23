<script lang="ts">
  /**
   * Number badges for quick select (see lib/keyboard/quickSelect.svelte.ts).
   * Holding the modifier alone for a moment shows the badges; pressing any
   * other key first (a Mod+K chord, say) never flashes them. While held, rows
   * are re-measured every frame so scrolling and filtering keep badges aligned.
   */
  import { onDestroy } from 'svelte';
  import { viewManager } from '../../services/extension/viewManager.svelte';
  import extensionManager from '../../services/extension/extensionManager.svelte';
  import { isBuiltInFeature } from '../../services/extension/extensionDiscovery';
  import {
    findQuickSelectTargets,
    isQuickSelectModifierKey,
    quickSelect,
  } from '../../lib/keyboard/quickSelect.svelte';
  import { getHostPlatform } from '../../lib/keyboard/hostPlatform';

  const SHOW_DELAY_MS = 180;
  const label = getHostPlatform() === 'macos' ? '⌘' : 'Ctrl';

  let badges = $state<{ n: number; top: number; left: number }[]>([]);
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;

  function tier2View(): boolean {
    const id = viewManager.activeView?.split('/')[0];
    return !!id && !isBuiltInFeature(id);
  }

  function forwardToView(phase: 'keydown' | 'keyup') {
    if (!tier2View()) return;
    const mac = getHostPlatform() === 'macos';
    extensionManager.forwardKeyToActiveView(
      {
        key: mac ? 'Meta' : 'Control',
        shiftKey: false,
        ctrlKey: !mac && phase === 'keydown',
        metaKey: mac && phase === 'keydown',
        altKey: false,
      },
      phase,
    );
  }

  function setHeld(next: boolean) {
    clearTimeout(showTimer);
    if (quickSelect.held === next) return;
    quickSelect.held = next;
    forwardToView(next ? 'keydown' : 'keyup');
  }

  function measure() {
    badges = findQuickSelectTargets().map((el, i) => {
      const r = el.getBoundingClientRect();
      return { n: i + 1, top: r.top + r.height / 2, left: r.right };
    });
    frame = requestAnimationFrame(measure);
  }

  $effect(() => {
    if (!quickSelect.held) {
      badges = [];
      return;
    }
    measure();
    return () => cancelAnimationFrame(frame);
  });

  function onKeydown(e: KeyboardEvent) {
    if (isQuickSelectModifierKey(e.key)) {
      if (e.repeat || e.altKey || e.shiftKey) return;
      clearTimeout(showTimer);
      showTimer = setTimeout(() => setHeld(true), SHOW_DELAY_MS);
      return;
    }
    // Any other key: a chord (Mod+K) or the quick-select digit itself.
    setHeld(false);
  }

  function onKeyup(e: KeyboardEvent) {
    if (isQuickSelectModifierKey(e.key)) setHeld(false);
  }

  function reset() {
    setHeld(false);
  }

  onDestroy(() => {
    clearTimeout(showTimer);
    cancelAnimationFrame(frame);
  });
</script>

<svelte:window
  onkeydowncapture={onKeydown}
  onkeyupcapture={onKeyup}
  onblur={reset}
  onvisibilitychange={reset}
/>

{#if badges.length}
  <div class="quick-select-layer" aria-hidden="true">
    {#each badges as b (b.n)}
      <span class="quick-select-badge" style:top="{b.top}px" style:left="{b.left}px">
        {label}
        {b.n}
      </span>
    {/each}
  </div>
{/if}

<style>
  .quick-select-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: var(--z-portal);
  }

  .quick-select-badge {
    position: absolute;
    transform: translate(calc(-100% - var(--space-3)), -50%);
    padding: var(--space-0-5) var(--space-2);
    border-radius: var(--radius-xs);
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    line-height: 1.4;
    color: var(--text-on-accent);
    background: var(--accent-primary-fill);
    box-shadow: var(--shadow-sm);
    white-space: nowrap;
  }
</style>

# MyrrhaLopes/asyar fork

Keyboard-first additions on top of upstream Asyar.

## Quick select (all lists)

Hold **Ctrl** (⌘ on macOS) for a moment and the first nine visible rows of the list in front get a number badge; **Ctrl+1…9** activates that row (same as clicking it). Works in the root results, built-in views, the Ctrl+K action panel and the Ctrl+P filter dropdown. Tier 2 extension views receive the held modifier and `Mod+digit` through `onKey` / the new `onKeyUp` so they can draw their own numbers.

- `asyar-launcher/src/lib/keyboard/quickSelect.svelte.ts`: target resolution and activation
- `asyar-launcher/src/components/layout/QuickSelectOverlay.svelte`: the badges

## Vim-style chords

| Chord               | Does                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| Alt+J / Alt+K       | down / up                                                            |
| Alt+L               | open (Enter)                                                         |
| Alt+H               | back (Escape; no-op at an empty root so it never hides the launcher) |
| Alt+G / Alt+Shift+G | first / last row (Home/End inside extension views)                   |

They are re-dispatched as the keys they stand for, so every list, popover and extension view handles them.

## Fixes

- **Ctrl+P never opens the print dialog.** Without an accessory, or with focus inside an extension iframe, the webview default (`window.print()`) used to run, stealing focus and leaving a print preview behind.
- **Tab in the Ctrl+P dropdown** accepts the highlighted (first matching) option instead of closing.
- **`browser.onTabsChanged` / `onPageChanged`** now work for extensions: the subscribe IPC dropped the router-injected `extensionId`, so Rust rejected every subscription with "extensionId required for subscribe".
- Extension iframes forward Mod+P, Mod+1…9, the bare modifier (down and up) and Alt+H/J/K/L/G to the launcher.

## Building / installing

```sh
pnpm install
(cd asyar-sdk && pnpm run build:all)
(cd asyar-ext-builder && bun install && bun run build:js)
node scripts/stage-default-extensions.mjs
cd asyar-launcher && ASYAR_DISABLE_UPDATER=1 pnpm tauri build --config src-tauri/tauri.fork.conf.json
```

`ASYAR_DISABLE_UPDATER` compiles out the upstream auto-updater (it would replace the fork), and `tauri.fork.conf.json` skips signed updater artifacts and builds only the NSIS installer (`src-tauri/target/release/bundle/nsis/`).

## Context

This is a presentation/interaction refinement on an already-clean foundation: Pico is scoped under `.pico`, layout uses container queries, and design values live in `app/design/tokens.ts` + `variants.ts`. The constraint is essentialist — refine the existing system, do not re-platform. It deliberately stays on Pico and does not adopt the Carbon migration proposed by `rearchitect-thinking-tool`.

User-locked decisions feeding this design:
- Editorial feed: **~1100px measure, 4-column masonry cap** (chosen from a width/density tradeoff).
- Iconography: **Phosphor, Light weight**, governed by Dieter Rams "less, but better" intent.
- **Headless-first, fully keyboard-driven**, "hardware-optimized real-time" feel; same data shown many ways (the "chameleon" view model).
- Shortcuts must **not fight reserved browser/OS combinations**.

## Goals / Non-Goals

**Goals**
- One shared editorial frame for every data view, so switching views feels like re-rendering the *same* page.
- A single, intentional icon system that is the source of truth (no per-component icon literals).
- The whole app operable from the keyboard, fast, with `Esc` reliable everywhere.
- A shortcut scheme that is collision-free against browsers and discoverable via `Cmd+K`.
- Accessibility as the substrate that makes the keyboard system real (focus, ARIA, reduced motion, contrast).

**Non-Goals**
- No data-layer, AI, auth, or PWA work (owned by other changes).
- No migration off Pico/Tailwind/`@nuxt/ui`'s `UIcon`; we keep `UIcon` and only change the icon *collection*.
- No new visual identity beyond refining the existing wordmark.

## Decisions

### D1 — Editorial measure via a shared shell, not per-page magic numbers
Introduce one source of truth for the editorial measure (a layout/`<EditorialShell>` wrapper or a single token-backed class) applied by every page, rather than editing `max-w-screen-2xl` in each `pages/*.vue`. Masonry caps at 4 columns by removing the wide container-query steps in `MasonryGrid.vue` (the 72rem/96rem `column-count: 5/6` rules). The measure (~1100px) and gutters become tokens so the whole system moves together.

*Why:* DRY + the token philosophy already documented in `tokens.ts`. Avoids drift between views and keeps the "chameleon" frame identical across grid/list/graph.

### D2 — Phosphor Light via Iconify collection swap, centralized
Add `@iconify-json/ph`; icons become `i-ph-<name>-light`. Keep `@nuxt/ui`'s `<UIcon>` — only the name strings change. All names flow through `cardTypeMeta` (`tokens.ts`) and `variants.ts`; components reference those, never raw `i-ph-*` literals, so weight/metaphor stays consistent and swappable. Remove `@iconify-json/lucide` once no `i-lucide-*` remains.

*Icon philosophy (Rams-grade), documented in `tokens.ts`:* one weight (Light); each glyph is the most honest, conventional representation of its function (no clever metaphors); pairs of opposite actions use visually paired glyphs; decorative icons are removed, not restyled. "As little design as possible."

### D3 — Keyboard scheme that never fights the browser
Reserved and therefore avoided: `Cmd+T/N/W/Q/R/L/D/F/P/S/0–9`, `Cmd+Shift+T`, browser find/zoom/tab-switching. The scheme:
- **Single-key, no modifier** for in-app actions when focus is not in a text field: e.g. `/` focus search, `?` open shortcut help, `v` cycle view (grid↔list), `Esc` dismiss. (Single keys are unused by browsers and are the Gmail/Linear-proven fast path.)
- **`g`-prefixed chords** for go-to navigation across the chameleon views: `g e` Everything, `g s` Spaces, `g r` Serendipity, `g g` Graph, `g a` Archive, `g t` Trash. Chords sidestep the `Cmd+digit` browser tab conflict entirely.
- **`Cmd+K`** command palette as the discoverable superset of everything above, plus a **dev-only** section (engine switcher, debug toggles) gated behind `import.meta.dev`.
- A text-input guard: shortcuts (except `Esc`) are suppressed while typing in inputs/textareas/contenteditable.

*Resolved:* the user's "`Cmd+0` and beyond" intent is delivered as **semantic, least-resistance mnemonics**, not digits. `Cmd+0` (zoom) and `Cmd+1–9` (tabs) stay with the browser. Switching is **modifier-free** when focus is outside a text field — `g`-prefixed chords keyed to the view's *name* (`g e` Everything, `g s` Spaces, `g r` Serendipity, `g g` Graph, `g a` Archive, `g t` Trash) so each key means something, plus single keys for the most-common actions (`/`, `?`, `v`, `Esc`). This is the fastest "hardware-real-time" path and is fully collision-free.

### D4 — Centralized keymap + single `Esc` owner
A `useKeyboard()` composable owns one global `keydown` listener and a registry of `{ keys, when, run, label, group }` entries (the same registry renders the `?` help sheet and the `Cmd+K` list — one source of truth). `Esc` resolves against a small layer stack (modal → palette → search → selection) so the topmost dismissible layer closes first and exactly once. This replaces the per-component `keydown` handler currently in `CommandPalette.vue`.

*Why:* avoids N independent listeners racing on `Esc`/`Cmd+K`; makes the shortcut surface self-documenting; keeps "headless-first" honest — actions exist in the registry independent of any button.

### D6 — oxlint (oxc) replaces ESLint as the default linter
Remove `eslint` + `@nuxt/eslint` and adopt **oxlint** as the project's linter. Add `.oxlintrc.json` with `correctness`/`suspicious`/`perf` = error and `style`/`pedantic` = off; enable the relevant plugins (`typescript`, `unicorn`, `oxc`, `jsx-a11y`, `import`, `promise` — `vue` where supported). Repoint `package.json` `lint` to `oxlint`, add `lint:fix` and a `check` (`oxlint && nuxt typecheck`). Drop the `eslint` block from `nuxt.config.ts` and the `@nuxt/eslint` module entry.

*Why:* matches the standing oxc-by-default discipline; far faster, and pairs with strict `nuxt typecheck`. Drive both to zero before handoff (binary truth). *Caveat:* oxlint's Vue SFC coverage is narrower than `eslint-plugin-vue`; where a Vue-specific rule is lost and genuinely needed, note it rather than silently regress.

### D5 — Debounce search at ~150–200ms, trailing
Search currently emits on every keystroke (`NavBar.vue` `@input` → `searchCards` → `/api/search`). Wrap with a trailing debounce (~150–200ms, tuned for the "real-time" feel) and cancel in-flight/stale responses so a fast typist doesn't render an earlier query's results. Empty/whitespace query returns to the default feed immediately (no request).

## Risks / Trade-offs

- **Density loss** from 4-column cap: fewer cards above the fold. Accepted per the explicit editorial choice; mitigated by tuned card sizing within the narrower measure.
- **Icon parity gaps:** a few Lucide glyphs may not have a 1:1 Phosphor name. Mitigation: choose the nearest honest Phosphor glyph and record the mapping in `tokens.ts`.
- **Chord discoverability:** `g`-prefixed chords are invisible without affordances. Mitigation: the `?` help sheet and `Cmd+K` palette both list them; `kbd` hints appear in the palette rows.
- **Keymap vs. component focus traps:** a global listener must respect input focus and modal focus traps. Mitigation: the text-input guard (D3) + layer stack (D4).

## Migration Notes

No data migration. Mechanical icon rename is the largest diff surface — do it via the centralized maps first, then a repo-wide `i-lucide-*` → `i-ph-*-light` sweep, then drop the Lucide dependency once `rg i-lucide app/` is empty.

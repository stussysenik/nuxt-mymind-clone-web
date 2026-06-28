## Why

The app already has a clean, scoped Pico foundation, container-query layouts, and a token-driven design system — but the presentation reads as a generic full-bleed dashboard rather than the intentional, *editorial* knowledge tool it wants to be. Three gaps:

1. **The feed fills the whole viewport** (`max-w-screen-2xl`, up to 6 masonry columns). There is no editorial centering, no breathing room, no sense that the central column is *the page*.
2. **Iconography is decorative, not intentional.** Icons are all Lucide, chosen by default rather than by meaning. There is no documented icon philosophy, so the marks carry no consistent weight or metaphor — the opposite of "less, but better."
3. **The product is mouse-first.** Search fires un-debounced on every keystroke; `Cmd+K` only swaps motion engines; `Esc` is handled ad-hoc per component; there is no way to drive the whole app from the keyboard. For a tool whose job is *the same data seen many ways* (grid · list · graph · serendipity · spaces), the fast path should be keys, not clicks.

This change refines the **presentation and interaction layer only**. It builds on the shipped Pico/token foundation and is independent of the data/AI re-architecture in `rearchitect-thinking-tool` (and deliberately stays on **Pico**, not the Carbon migration that change proposes, per the locked styling direction).

## What Changes

- **Editorial feed layout:** Constrain the central column to a ~1100px editorial measure with generous left/right gutters; cap the masonry at **4 columns**. Apply the same centered measure across every "chameleon" view (grid, list, graph, archive, trash) so the *same data seen differently* shares one editorial frame. Inspiration: Cargo.site editorial layouts.
- **Intentional iconography:** Replace Lucide with **Phosphor (Light weight)** as a single, consistent stroke. Document a Dieter-Rams-grade icon philosophy — every glyph maps honestly to its function, one weight, restrained metaphors — and centralize all icon names so the system stays the single source of truth. Refine the wordmark to carry the same intent.
- **Keyboard command system (headless-first):** Make the entire app operable from the keyboard, fast. `Esc` universally dismisses the topmost layer; a documented shortcut scheme drives view-switching and navigation using **semantic, non-contested keys** (modifier-free single keys + `g`-prefixed mnemonic chords like `g e`/`g s`) — `Cmd+0`/`Cmd+1–9` stay with the browser so we never fight reserved OS/browser shortcuts. Expand the existing `Cmd+K` palette from a motion-engine switcher into the **command spine** — every user action and dev-only affordance reachable through it.
- **Accessible interaction patterns:** Debounce search; standardize loading/empty/error states; ensure visible focus, ARIA labels on icon-only controls, semantic landmarks, a skip link, reduced-motion support, and AA contrast — so the keyboard system is genuinely usable, not just present.

## Capabilities

### New Capabilities
- `editorial-feed-layout`: A centered ~1100px editorial measure with generous gutters and a 4-column masonry cap, shared across all data views (the "chameleon" frame).
- `intentional-iconography`: Phosphor Light as the single icon system, governed by a documented Rams-grade icon philosophy, centralized in tokens.
- `keyboard-command-system`: Headless-first, fully keyboard-operable app — universal `Esc`, a non-contested shortcut scheme, and a `Cmd+K` command palette as the spine for user and dev-only actions.
- `accessible-interaction`: Debounced search, consistent loading/empty/error states, and baseline WCAG 2.1 AA accessibility (focus, ARIA, landmarks, reduced motion, contrast).
- `oxc-linting`: oxlint (oxc) as the default linter, replacing ESLint, with a clean lint+typecheck gate.

### Modified Capabilities
_None — `openspec/specs/` has no baseline yet; all capabilities above are newly added._

## Impact

- **Layout:** `app/pages/*.vue` main containers (`max-w-screen-2xl` → editorial measure), `MasonryGrid.vue` (column-count cap), `FeedList.vue`. Likely a shared `<EditorialShell>`/layout to avoid repeating the measure per page.
- **Icons:** add `@iconify-json/ph`, remove `@iconify-json/lucide`; rewrite `i-lucide-*` → `i-ph-*-light` across components, centralized via `app/design/tokens.ts` (`cardTypeMeta`) and `variants.ts`; refine `AppLogo.vue` / NavBar wordmark.
- **Keyboard:** new `app/composables/useKeyboard.ts` (or a keymap registry) + expanded `CommandPalette.vue`; `Esc` handling consolidated; per-view shortcut registration in `NavBar.vue`/pages.
- **Interaction/a11y:** debounce in `NavBar.vue`/`useCards.ts` search path; shared loading/empty/error components; `app.vue`/layout skip link + landmarks; `prefers-reduced-motion` honored by the motion engines.
- **Tooling:** remove `eslint` + `@nuxt/eslint`; add `oxlint` + `.oxlintrc.json`; repoint `lint`, add `lint:fix`/`check`; drop the `eslint` block + module from `nuxt.config.ts`.
- **No backend/data changes.** No new env or secrets. No dependency on Supabase/Surreal/NIM work.
- **Relationship:** Presentation-layer refinement on the Pico baseline; does not touch and is not blocked by `rearchitect-thinking-tool` or `product-completion-rearchitecture`. Supersedes the *visual* direction of that change's `carbon-ui-system` delta (Pico, not Carbon) but does not modify its spec.

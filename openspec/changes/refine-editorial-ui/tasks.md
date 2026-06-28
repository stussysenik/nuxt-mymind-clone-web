# Tasks

## 1. Editorial feed layout
- [x] 1.1 Add editorial measure + gutter tokens to `app/design/tokens.ts` and expose a shared layout wrapper (`app/layouts/default.vue` or `<EditorialShell>`) that applies them
- [x] 1.2 Replace `max-w-screen-2xl` per-page containers (`app/pages/*.vue`) with the shared shell so all views inherit one centered measure
- [x] 1.3 Cap masonry at 4 columns in `MasonryGrid.vue` (remove the 72rem/96rem `column-count: 5/6` container-query steps); verify reflow 4→3→2 with no overflow
- [x] 1.4 Verify the chameleon frame: grid, list, graph, archive, trash share identical measure/gutters/chrome
- [x] 1.5 `pnpm typecheck` + visual check at 1440px and 768px

## 2. Intentional iconography
- [x] 2.1 Add `@iconify-json/ph`; remove `@iconify-json/lucide` from `package.json` (after 2.4)
- [x] 2.2 Document the Rams-grade icon philosophy as a comment block in `app/design/tokens.ts`
- [x] 2.3 Rewrite `cardTypeMeta` icons (and `cardTypeIcon` fallback) to `i-ph-*-light`; mirror any icon classes in `app/design/variants.ts`
- [x] 2.4 Sweep all components for `i-lucide-*` → `i-ph-*-light` (NavBar, SaveBar, FeedList, MindCard, CardDetailModal, CommandPalette, ThemePicker, StepBadge, pages/*); pick the most function-honest Phosphor glyph and record any non-1:1 mapping
- [x] 2.5 Refine the wordmark/`AppLogo.vue` to match the Light-weight intent
- [x] 2.6 `rg "i-lucide" app/` returns empty; `pnpm typecheck`; visual icon sweep

## 3. Keyboard command system
- [x] 3.1 Create `app/composables/useKeyboard.ts`: one global `keydown` listener + a registry of `{ keys, when, run, label, group, hint }` entries, with a text-input/contenteditable guard
- [x] 3.2 Implement the `Esc` layer stack (modal → palette → search → selection); migrate `CommandPalette.vue` off its local `keydown` handler onto the registry
- [x] 3.3 Register the non-contested scheme: `/` focus search, `?` help, `v` cycle grid/list, `g`-prefixed go-to chords (e/s/r/g/a/t); confirm no browser-reserved combo is intercepted
- [x] 3.4 Expand `CommandPalette.vue` into the command spine: list registry actions, arrow/enter/esc, plus an `import.meta.dev`-gated dev section (engine switcher, debug toggles)
- [x] 3.5 Build the `?` help sheet rendering the registry grouped by section
- [x] 3.6 Manual pass: every view reachable and every primary action triggerable by keyboard only; production build hides dev commands

## 4. Keyboard hints
- [x] 4.1 Add a `<Kbd>` hint component (or reuse `kbd` styling) that reads keys from the registry and renders the platform-correct modifier (`⌘`/`Ctrl`)
- [x] 4.2 Show hints in palette rows, the `?` sheet, and key control tooltips
- [x] 4.3 Verify hints match actual bindings (single source of truth — no hardcoded hint strings)

## 5. Accessible & fluid interaction
- [x] 5.1 Debounce search (~150–200ms, trailing) in the `NavBar.vue` → `useCards.searchCards` path; cancel/ignore stale responses; empty query restores feed with no request
- [x] 5.2 Standardize loading/empty/error states across views (shared components); error state offers retry; loading announced to AT
- [x] 5.3 Tactile feedback: distinct hover + active/press states on buttons, cards, nav items via `variants.ts` recipes; keep motion fluid and interruptible
- [x] 5.4 Honor `prefers-reduced-motion` in the motion engines (CSS/GSAP/Motion.dev)
- [x] 5.5 A11y baseline: visible `focus-visible` rings, `aria-label` on every icon-only control, header/nav/main landmarks, a skip link in the layout, AA contrast check
- [x] 5.6 Run `pnpm lint` + `pnpm typecheck`; manual keyboard + reduced-motion + contrast spot-check

## 6. oxc linting (replace ESLint)
- [x] 6.1 Remove `eslint` + `@nuxt/eslint`; add `oxlint`; drop the `eslint` block and `@nuxt/eslint` module from `nuxt.config.ts`
- [x] 6.2 Add `.oxlintrc.json` (correctness/suspicious/perf = error; style/pedantic = off; plugins typescript/unicorn/oxc/jsx-a11y/import/promise, vue where supported)
- [x] 6.3 Repoint `package.json`: `lint` → `oxlint`, add `lint:fix`, add `check` (`oxlint && nuxt typecheck`)
- [x] 6.4 Run `pnpm check`; fix genuine findings, justify any disabled rule, note any lost Vue-specific coverage; drive to zero

## 7. Validation
- [x] 7.1 `openspec validate refine-editorial-ui --strict --no-interactive` passes
- [x] 7.2 `pnpm check` clean; full app build (`pnpm build`) succeeds; smoke-test the feed, search, palette, and keyboard nav

## Implementation notes

**Disabled oxlint rules (justified — they fight legitimate patterns, not bugs):**
- `no-underscore-dangle` — intentional private/temp names (`_store`, `_client`, `_tag`, palette's `l_/m_/s_`).
- `unicorn/no-array-sort` — every hit sorts a freshly-built, locally-owned array; in-place sort is correct and idiomatic there.
- `promise/always-return`, `promise/no-callback-in-promise` — the swappable motion engines use fire-and-forget `.then()` callbacks by design.
- Genuine findings were fixed, not silenced: `oxc/no-map-spread`, `unicorn/prefer-set-has`, `unicorn/prefer-array-find`.
- Lost Vue-specific coverage vs `eslint-plugin-vue`: template-level rules (e.g. `vue/require-v-for-key`) are narrower under oxlint's `vue` plugin; `nuxt typecheck` (vue-tsc) still type-checks templates.

**Out-of-spec fix folded in at user request (not in the original deltas):** URL saves never scraped a thumbnail — enrichment only wrote title/tags/summary and `CardPatch` couldn't carry `image_url`. Added `server/utils/scrape.ts` (bounded Open Graph fetch), widened `CardPatch`/all three repos with `image_url`, and wired scraping into both the inline (`save.post.ts`) and durable (Temporal workflow) enrichment paths. The `CardDetailModal` Close/Esc were unified onto the keyboard layer stack.

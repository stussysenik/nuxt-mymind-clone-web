# Tasks — product-completion-rearchitecture

Ordered by dependency. Each phase is independently buildable/verifiable. `[ ]` = pending.

## Phase 1 — Database & Auth Migration (Surreal Cloud)
- [ ] Remove `@nuxtjs/supabase` and `@supabase/supabase-js` from the project.
- [ ] Refactor `server/utils/` to establish a global `Surreal` client connecting to SurrealDB Cloud.
- [ ] Implement SurrealDB Authentication (Sign Up / Login / JWT handling).
- [ ] Migrate the `SaveBar` optimistic CRUD operations from Supabase to SurrealDB.

## Phase 2 — Design System Overhaul (UnoCSS + CVA)
- [ ] Remove `tailwindcss` and `@nuxt/ui`.
- [ ] Install `@unocss/nuxt` and configure `uno.config.ts` to match the application's design tokens.
- [ ] Refactor core UI components (buttons, inputs, cards) to use `cva` and UnoCSS utility classes.

## Phase 3 — UI State & Animation (XState + GSAP)
- [ ] Define the primary UI state machine in `app/machines/uiMachine.ts` using `xstate`.
- [ ] Create a Vue composable `useUIStateMachine` to expose the machine to the app.
- [ ] Implement `gsap` animations hooked into XState transitions (e.g., card entry, save timeline) without triggering Vue re-renders.

## Phase 4 — Temporal.io Completion
- [ ] Update `server/temporal/activities.ts` to read/write from SurrealDB instead of Supabase.
- [ ] Verify the full lifecycle: Client saves card -> SurrealDB -> Temporal Workflow -> GLM-4.7 Enrichment -> SurrealDB update -> Client UI reacts.

## Phase 5 — PWA & Visualization
- [ ] Install and configure `@vite-pwa/nuxt` for the native app feel (manifest, service worker).
- [ ] Implement the "own documents" graph visualization view using `d3-force` and SurrealDB data.

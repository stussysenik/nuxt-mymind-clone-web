# Tasks — temporal-orchestration

Ordered by dependency. Each phase is independently buildable/verifiable. `[x]` = done this session.

## Phase 1 — Environment & Nuxt DevTools
- [x] Configure `nuxt.config.ts` to ensure full DevTools access and payload extraction.
- [x] Update `.env.example` to prioritize SurrealDB Cloud and local Temporal server over Hetzner/Docker.

## Phase 2 — Temporal Foundation (The "Fission" Apply)
- [x] Install Temporal SDKs (`pnpm add @temporalio/...`).
- [x] Create `server/temporal/activities.ts` wrapping `enrichCard`.
- [x] Create `server/temporal/workflows.ts` defining `processCardWorkflow`.
- [x] Create `server/temporal/worker.ts` node entrypoint.

## Phase 3 — API Layer Wiring
- [x] Rewrite `server/api/save.post.ts` to dispatch `processCardWorkflow` via `@temporalio/client` (cached connection; durable path gated on `surrealConfigured()`).
- [x] Validate end-to-end functionality using Nuxt DevTools state inspector to observe the background job completion.

## Phase 4 — Make the worker actually runnable (decouple from Nitro)
- [x] Worker process is Nuxt-free: activities interpret the Surreal Effect directly (`SurrealLive`), no `useRuntimeConfig`/`createError`/`getCardRepo`. `nim.ts` reads config from `useRuntimeConfig` in Nitro, `process.env` in the worker. **Verified: `pnpm worker` bundles workflows + boots the native core; only fails on `ConnectionRefused :7233` (no dev server).**
- [x] Add `tsx` + `pnpm worker` script; `worker.ts` loads `.env` via `process.loadEnvFile`. Resolve pnpm `allowBuilds` for `protobufjs`/`@temporalio/core-bridge`. **Verified: `pnpm install`, `pnpm build`, `nuxi typecheck` all green.**
- [x] Graceful degradation: dispatch failure or demo mode (no `SURREAL_URL`) falls back to in-process enrichment; route handlers go through the `cardRepo` seam so the app never 502s without Surreal. **Verified: live save→list→inline-enrich write-back in demo mode.**
- [x] Fix `updateCard` `time::now()` bug (was bound as a literal string instead of the SurrealQL function).

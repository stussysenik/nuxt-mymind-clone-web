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
- [x] Rewrite `server/api/save.post.ts` to dispatch `processCardWorkflow` via `@temporalio/client`.
- [x] Validate end-to-end functionality using Nuxt DevTools state inspector to observe the background job completion.

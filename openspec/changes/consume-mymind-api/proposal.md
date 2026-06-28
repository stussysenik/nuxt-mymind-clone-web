# Consume mymind-api

## Why
This Nuxt app currently ships its own copy of the card/search/graph data layer:
`server/utils/cardRepo.ts`, `server/utils/surreal.ts` + `surrealRepo.ts`,
`server/utils/supabaseRepo.ts`, and the `server/api/cards/*`, `server/api/search`,
`server/api/graph` routes. This is a parallel re-implementation of the exact logic
that now lives once in the shared `mymind-api` service
([github.com/stussysenik/mymind-api](https://github.com/stussysenik/mymind-api),
Elysia on Bun + SurrealDB Cloud). Keeping it here means the Nuxt repo holds database
credentials it should not, and drifts from the other four stacks.

`mymind-api` is the single data source for all five mymind stacks. This change makes
Nuxt a thin client of it, so this repo holds zero database logic and one contract.

## What Changes
- **NEW** the app reads and writes all card/search/graph data through the shared
  `mymind-api` Eden typed client — `import { createClient } from '@mymind/api/client'`,
  `createClient(baseUrl, jwt).v1.cards.get({ query })` — configured from runtime config.
- **NEW** requests carry the native SurrealDB JWT as `Authorization: Bearer <jwt>`;
  the API (not this app) owns auth and record-level scoping.
- **REMOVED** local server-side data logic: `server/utils/cardRepo.ts`,
  `surreal.ts`, `surrealRepo.ts`, `supabaseRepo.ts`, and the duplicated
  `server/api/cards/*`, `server/api/search`, `server/api/graph` routes. The Nuxt app
  no longer opens a SurrealDB or Supabase connection.
- **CHANGED** the client composable layer (`app/composables/useCards.ts` and callers)
  targets the Eden client surface instead of local `/api/*` `$fetch` calls.
- README documents the shared-backend dependency.

## Impact
- Affected specs: `data-access` (ADDED)
- Removes DB credentials/env from this repo (`SURREAL_*`, `SUPABASE_*`); adds one
  API base URL + the auth token seam.
- Depends on `mymind-api` publishing `@mymind/api` (Eden client + OpenAPI). Paired
  with the upstream `extract-shared-data-backend` change.
- Code-only data calls are re-pointed; the UI/component layer is untouched.
- Temporal/enrichment and AI server code (`server/temporal/*`, `server/api/ai/*`,
  `server/api/save`) are out of scope here except where they read the database
  directly — those reads move to the API client too.

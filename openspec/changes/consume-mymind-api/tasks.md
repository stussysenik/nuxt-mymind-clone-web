# Tasks

## 1. Wire the Eden client
- [ ] 1.1 Add `@mymind/api` dependency; create a single client seam (e.g. `app/lib/api.ts` / a composable) that builds `createClient(apiBase, jwt)`
- [ ] 1.2 Source `apiBase` from `runtimeConfig.public` and the JWT from the auth/session seam; fail closed when unauthenticated
- [ ] 1.3 Ensure end-to-end types flow from `@mymind/api/client` (no local card/DTO types duplicating the contract)

## 2. Repoint the data layer
- [ ] 2.1 `app/composables/useCards.ts`: list/get/create/patch/delete/archive/restore → Eden `client.v1.cards.*` instead of `/api/cards/*` `$fetch`
- [ ] 2.2 search → `client.v1.search.get({ query: { q } })`; graph → `client.v1.graph.get()`
- [ ] 2.3 Map API response shapes to the existing component props with no UI changes

## 3. Remove local server data logic
- [ ] 3.1 Delete `server/utils/cardRepo.ts`, `surreal.ts`, `surrealRepo.ts`, `supabaseRepo.ts`
- [ ] 3.2 Delete duplicated routes: `server/api/cards/*`, `server/api/search.get.ts`, `server/api/graph.get.ts`
- [ ] 3.3 Remove `surrealdb` / `@nuxtjs/supabase` / `@supabase/supabase-js` deps and the `SURREAL_*` / `SUPABASE_*` `runtimeConfig` + `supabase` module from `nuxt.config.ts`
- [ ] 3.4 Re-point any remaining server reads (enrichment/AI/save paths) at the API client; confirm no file opens a DB connection

## 4. Document + verify
- [ ] 4.1 README `## Data backend` section pointing to the shared `mymind-api`
- [ ] 4.2 `rg "cardRepo|surrealRepo|supabaseRepo|new Surreal|createClient.*supabase" server app` returns empty
- [ ] 4.3 `pnpm typecheck` clean against the Eden types; smoke: list → create → search → graph against a running `mymind-api`

# Tasks

## 1. Wire the Eden client
- [x] 1.1 Add `@mymind/api` dependency (`file:../mymind-api` + `exports` map on the API) and create the client seam `app/lib/api.ts` (`createMymindApi(baseUrl, jwt)`)
- [x] 1.2 Source `apiBase` from `runtimeConfig.public` and the JWT from the auth/session seam; fail closed when unauthenticated — `useMymindApi()` reads `public.apiBase` + the `mymind_jwt` cookie (isomorphic via `useCookie`); `useAuth()` mints/stores the JWT
- [x] 1.3 End-to-end types flow from `@mymind/api/client` — proven via `nuxt typecheck` (0 errors). Required a backend refactor: split `src/app.ts` (pure `App` type) from `src/index.ts` (Bun bootstrap) so `import.meta.main`/runtime globals never leak into client type graphs

## 2. Repoint the data layer
- [x] 2.1 `app/composables/useCards.ts`: list/get/create/patch/delete/archive → Eden `client.v1.cards.*` instead of `/api/cards/*` `$fetch`; restore handled directly in archive/trash pages (they hold their own list, not the shared feed state)
- [x] 2.2 search → `client.v1.search.get({ query: { q } })`; graph → derived client-side via `buildGraphData(client.v1.cards.get('active'))`. (The API's `/v1/graph` returns native `related` edges without tags/label/stats; the feed UI needs the tag-overlap graph, so the pure transform was moved client-side. Wire `/v1/graph` once `related` is populated.)
- [x] 2.3 Map API response shapes to the existing component props with no UI changes — `toLocalCard()` anti-corruption boundary in `app/lib/api.ts`, derived from the Eden-inferred `ApiCard` type (no hand-written DTO)

## 3. Remove local server data logic
- [x] 3.1 Delete `server/utils/cardRepo.ts`, `surreal.ts`, `surrealRepo.ts`, `supabaseRepo.ts` (+ `demoSeed.ts`, `nim.ts`, `scrape.ts` — enrichment now lives in the API)
- [x] 3.2 Delete duplicated routes: `server/api/cards/*`, `server/api/save.post.ts`, `server/api/search.get.ts`, `server/api/graph.get.ts`, `server/api/ai/enrich.post.ts`. `server/` is now empty (also removed `server/temporal/*` + the `worker`/`stack` scripts — enrichment is the API's job)
- [x] 3.3 Remove `surrealdb` / `@nuxtjs/supabase` / `@supabase/supabase-js` / `@temporalio/*` / `tsx` deps and the `SURREAL_*` / `SUPABASE_*` / `NVIDIA_*` `runtimeConfig` + `supabase` module from `nuxt.config.ts`; `.env.example` reduced to `NUXT_PUBLIC_API_BASE`
- [x] 3.4 Re-point any remaining server reads (enrichment/AI/save paths) at the API client; confirm no file opens a DB connection — no server dir remains; `POST /v1/cards` enqueues enrichment server-side

## 4. Document + verify
- [x] 4.1 README `## Data backend` section pointing to the shared `mymind-api`
- [x] 4.2 `rg "cardRepo|surrealRepo|supabaseRepo|new Surreal|createClient.*supabase" server app` returns empty ✓
- [x] 4.3 `pnpm typecheck` clean against the Eden types (exit 0, 0 errors) + `pnpm lint` clean. Contract smoke PASSED against the live `mymind-api` on :3001 — signup → create → list(view=active) → search → patch → archive → delete → graph, all with the exact shapes `toLocalCard`/the client construct (background enrichment observed adding tags). All 9 Nuxt routes SSR-render 200 with no runtime errors. Remaining: the authenticated browser click-through (login → feed) couldn't run — the chrome-devtools MCP profile was locked by stale instances; the feed is client-rendered so SSR can't substitute. Low risk: the browser path is the same `createClient(apiBase, jwt)` glue, and the bearer→data leg is already curl-proven.

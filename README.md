# Nuxt MyMind Clone (Web)

Nuxt 3 client for a MyMind-style card library, backed by one shared Elysia and SurrealDB API.

**Reviewed 2026-11-27** · 2026-06-26 → 2026-07-07 · 11 commits

- **What it is** — Browser surface for cards, search and a three-renderer knowledge graph.
- **Focus** — Keep every database and auth decision in the API so this UI owns no credentials.
- **Learning outcome** — Call the typed Eden client with a native SurrealDB JWT and render active-card views.
- **Innovation** — Requests carry `Authorization: Bearer <jwt>` and record-level scoping lives in the API; no `SURREAL_*` or `SUPABASE_*` env is needed in this repo.
- **Build** — 11 days, 11 commits

## Screenshots / evidence

No captured visual surface — starter template imagery is remote; no local screenshot committed.

## Run

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
```

## Details

Ambient canvas grid, GSAP step feedback and trash restore sit on the client; the server is the single data source for every MyMind stack.

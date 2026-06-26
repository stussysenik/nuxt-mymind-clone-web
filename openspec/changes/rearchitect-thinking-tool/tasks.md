# Tasks — rearchitect-thinking-tool

Ordered by dependency. Each phase is independently buildable/verifiable. `[x]` = done this session.

## Phase 0 — Done (verified)
- [x] Replace GLM with NVIDIA NIM (`server/utils/nim.ts`, repointed `save.post.ts` + `ai/enrich.post.ts`, runtime config, `.env.example`); fixed EOL model id → `moonshotai/kimi-k2.6`. **Verified: live HTTP 200.**
- [x] XState save FSM (`app/machines/stepMachine.ts`) + RxJS progress tween (`app/composables/rxTween.ts`); `useStepFeedback` internals rewritten, public API preserved; MobX dropped. **Verified: build passes.**

## Phase 1 — Surreal data layer + Effect.ts  (env-driven: Surreal Cloud now, self-host later = same code)
- [x] Add deps: `surrealdb` (2.0.4), `effect` (3.21.4). Added `SURREAL_URL/NS/DB/TOKEN/USER/PASS` to runtime config + `.env.example`. **Verified: build passes.**
- [x] `server/utils/surreal.ts`: Effect `SurrealLive` scoped layer (env-driven connect/auth/use ns+db, token-or-user/pass), typed errors `SurrealError | NotFound | ValidationError`, exponential retry schedule, `query`/`runSurreal` helpers. **Verified: build passes.**
- [~] Surreal schema authored (`surreal/schema.surql`): `card`/`space` docs, `related` edges (`weight`, `kind`), FTS analyzer/index. HNSW cosine index left commented until embedding `d` frozen (Phase 2). **Apply pending live creds.**
- [x] Rewrite every `server/api/**` handler onto Effect+Surreal (save, cards CRUD, archive/restore, search, graph). Remove `server/utils/supabase.ts`. **Verified: build + typecheck pass.**
- [ ] Migration script Supabase→Surreal: resumable by `created_at` cursor, bounded concurrency, field-fidelity preserved. **Verify: row counts match; spot-check fidelity.** _(needs live creds)_
- [ ] Remove `@nuxtjs/supabase`, `@supabase/supabase-js`, Pinecone usage + env. **Verify: build + grep clean.**

## Phase 2 — AI enrichment + embeddings
- [ ] Resolve NIM embedding model id + dimension `d` from the NIM catalog; freeze HNSW `DIMENSION`.
- [ ] `enrichCard` also calls NIM embeddings; persist vector on the card; key by content hash (idempotent).
- [ ] Surface enrichment/embedding errors into step feedback (error state + message); bare card still saved.
- [ ] Backfill embeddings for migrated cards (streamed, concurrency-capped). **Verify: every card has a non-empty embedding.**

## Phase 3 — Semantic discovery
- [ ] Vector search endpoint (HNSW top-k) + keyword FTS fallback; wire NavBar search to it. **Verify: meaning-match with no shared keyword returns the card.**
- [ ] "Find similar" (top-k NN excluding self) in card detail.
- [ ] Recompute graph edges from thresholded kNN + `RELATE` links; persist `related` edges; `graph.get` becomes a traversal. **Verify: edges reflect similarity, not tag overlap; edge count O(k·n).**
- [ ] Chat-with-your-mind: retrieve top-k → NIM answer citing cards. **Verify: answer links the retrieved cards.**

## Phase 4 — Identity / access
- [ ] Server-side owner identity resolution; remove all `demo-user` literals. **Verify: grep finds none in handlers.**
- [ ] Single-owner unlock (session/token); block unauthenticated mutations with `401`. **Verify: anonymous write → 401.**

## Phase 5 — Carbon Vue + Xerox aesthetic + native PWA
- [ ] Add `@carbon/vue`, `carbon-components`, `sass`; Nuxt client plugin registering Carbon; import Carbon styles scoped to avoid Tailwind conflict.
- [ ] Replace `UApp`/`UButton`/`UDropdownMenu`; decide icon strategy for the 23 `UIcon` (Carbon icons vs minimal iconify wrapper); remove `@nuxt/ui`. **Verify: build; no `<U…` components remain.**
- [ ] Define + document Xerox/early-computing design tokens (type/color/spacing/border/motion); apply across components.
- [ ] PWA: manifest + service worker (offline app shell) via Nuxt PWA; native gestures/standalone polish. **Verify: installable; offline shell loads.**

## Phase 6 — High-fidelity export
- [ ] Export: per-card Markdown + YAML front-matter + asset blobs → downloadable bundle.
- [ ] Import: round-trip reconstruct cards/tags/relations/assets. **Verify: export→import is lossless.**
- [ ] Board/space-level export (self-contained collection).

## Phase 7 — Agentic + MCP
- [ ] MCP server exposing search/read/create/relate tools over the Surreal knowledge base; auth required for writes.
- [ ] Research/expand agent (propose related cards via NIM) + auto-link agent (propose `related` edges) — both propose, user confirms. **Verify: external MCP client can search and create through the same pipeline.**

## Cross-cutting
- [ ] Keep `pnpm build` green after each phase; add tests at the Effect/data-layer seam (interpret against a stub layer — no live DB needed).
- [ ] Update `CLAUDE.md` + `.env.example` as systems are swapped; archive this change when shipped.

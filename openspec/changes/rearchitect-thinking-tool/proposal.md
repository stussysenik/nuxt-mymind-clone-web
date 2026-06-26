## Why

The app today is a solid single-user MVP, but its central promise — an *AI-powered visual knowledge manager* — is hollow. The `cards.embedding vector(1536)` column exists, a `match_cards()` similarity function exists, and the save UI even animates an "Indexing…" step, yet **nothing ever generates an embedding**. Search is therefore keyword-only (`ilike`), the knowledge graph draws edges from naive shared-tag co-occurrence, and there is no semantic rediscovery at all. Meanwhile data lives in managed Supabase + Pinecone, which contradicts the product's stated philosophy: a **self-hosted, file-/asset-owning "forever standard"** thinking tool the user controls end to end.

This change re-founds the product around three commitments the user has locked:

1. **SurrealDB as the single source of truth**, self-hosted on the existing Hetzner/Coolify BYOA box — used to its fullest (documents + native `RELATE` graph edges + HNSW vector index), collapsing Supabase *and* Pinecone into one owned store.
2. **NVIDIA NIM (`moonshotai/kimi-k2.6`, verified live)** as the AI backbone for both enrichment *and* embedding generation — filling the hollow core so semantic search, semantic graph, and chat-with-your-mind become real.
3. A **native-feeling PWA** skinned in **Carbon Vue** with a Xerox-PARC / early-computing-age desktop aesthetic, motion driven by the already-landed XState + RxJS spine and server IO made typed/total with Effect.ts.

## What Changes

- **Data layer:** Replace `@nuxtjs/supabase` + the Supabase client with a SurrealDB data layer accessed through **Effect.ts** typed effects (typed errors, retries, resource safety). Define a Surreal schema (documents for cards/spaces, `RELATE` edges, HNSW vector index). Migrate existing Supabase rows. **Remove Pinecone.**
- **AI enrichment (modified):** Extend NIM enrichment to also call a NIM **embedding** model and persist the vector on save; surface real enrichment/embedding errors instead of failing silently.
- **Semantic discovery (new):** Vector search endpoint + "find similar"; recompute knowledge-graph edges from vector similarity (kNN) and explicit `RELATE` links rather than tag overlap; chat-with-your-mind (RAG over cards).
- **Carbon UI system (new):** Migrate `@nuxt/ui` → Carbon Vue, establish the Xerox/early-GUI design tokens, and ship a real installable PWA (manifest, service worker, offline shell, native gestures).
- **High-fidelity export (new):** Export the mind as portable Markdown + front-matter + asset blobs (Obsidian-grade), plus board/catalog exports (Pinterest / Capture One spirit).
- **Agentic + MCP (new):** An agent layer (research/expand, auto-link) and an **MCP server** exposing the knowledge base (read + write cards, search, graph) to any external AI client.
- **Auth (modified):** Replace `demo-user` hardcoding with a single-owner identity model (personal-first), keeping the door open to multi-user later.

## Capabilities

### New Capabilities
- `surreal-data-layer`: SurrealDB as source of truth, accessed via Effect.ts typed IO; schema, edges, vector index, and Supabase→Surreal migration.
- `ai-enrichment`: NIM enrichment that additionally generates and persists embeddings, and reports errors rather than swallowing them.
- `semantic-discovery`: Embedding-backed semantic search, find-similar, semantic graph edges, and chat-with-your-mind (RAG).
- `identity-access`: Single-owner identity resolved server-side, replacing `demo-user` hardcoding.
- `carbon-ui-system`: Carbon Vue component system, Xerox/early-computing design tokens, and installable native-feeling PWA.
- `high-fidelity-export`: Portable, lossless export/import of cards and boards (Markdown + assets, catalog formats).
- `agentic-mcp`: Agent workflows over the knowledge base plus an MCP server exposing it to external AI clients.

### Modified Capabilities
<!-- None: greenfield OpenSpec baseline; all capabilities are newly specified. -->
_None — this is the first spec baseline; all capabilities above are newly added._

## Impact

- **Removed deps/systems:** `@nuxtjs/supabase`, `@supabase/supabase-js`, Pinecone (`PINECONE_*`).
- **Added deps:** `surrealdb` (JS SDK), `effect`, `@carbon/vue` + `carbon-components` + `sass`, `@vite-pwa/nuxt` (or Nuxt PWA), an MCP server runtime.
- **Server:** every `server/api/**` handler (currently `demo-user` + Supabase) is rewritten onto the Effect+Surreal layer; `server/utils/supabase.ts` removed, `server/utils/surreal.ts` + `server/utils/nim.ts` (embeddings) added.
- **Client:** `@nuxt/ui` (`UApp`/`UButton`/`UDropdownMenu`/`UIcon`) replaced by Carbon; new PWA plumbing.
- **Env/secrets:** add `SURREAL_URL/NS/DB/TOKEN`; drop `SUPABASE_*` and `PINECONE_*` once migration verified.
- **Data:** one-time migration of existing Supabase `cards` into Surreal; embeddings backfilled.
- **External blocker:** needs the SurrealDB connection string (from Surreal Cloud console) or Coolify admin access to the Hetzner box before the data layer can be verified end to end.

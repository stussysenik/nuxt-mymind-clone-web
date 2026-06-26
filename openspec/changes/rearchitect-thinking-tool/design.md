# Design — rearchitect-thinking-tool

## Context

A re-architecture spanning storage, AI, UI, and an agent/MCP surface. This document records the cross-system reasoning, the data model, and — per explicit requirement — the **algorithmic complexity (DSA)** of every non-trivial operation, so we choose structures deliberately rather than by default.

Notation: `n` = number of cards, `m` = number of edges, `d` = embedding dimension (1024–1536), `k` = neighbors/results requested, `t` = force-simulation ticks.

## Architecture (layers)

```
PWA shell (Carbon Vue + Tailwind, Xerox tokens)
  │  XState (FSM) · RxJS (motion streams) · GSAP (render)
Nitro server/api  ──  Effect.ts typed IO  ──┐
  │                                          ├─ SurrealDB (truth: docs + RELATE + HNSW)
  │                                          └─ NVIDIA NIM (kimi-k2.6 chat + embeddings)
MCP server (read/write/search/graph) ── external AI clients
```

Single source of truth = SurrealDB. Every read/write is an `Effect` value (typed success, typed error channel, retry schedule), so the server layer is total and testable without a live DB (the effect is interpreted against a stub layer in tests).

## Data model (SurrealDB)

- `card` (document): `id, type, title, content, url, image_url, tags[], metadata{}, embedding<float>[], created_at, updated_at, deleted_at, archived_at`.
- `space` (document): `id, name, query, is_smart`.
- Edges via native graph: `RELATE card:a -> related -> card:b SET weight, kind` where `kind ∈ {semantic, tag, manual, temporal}`.
- Vector index: `DEFINE INDEX card_vec ON card FIELDS embedding HNSW DIMENSION <d> DIST COSINE;`
- Full-text: `DEFINE ANALYZER` + search index on `title`/`content` for the keyword fallback.

Choosing SurrealDB lets the *same* store answer document queries, graph traversals, and ANN vector search — removing the Supabase+Pinecone split and the cross-store consistency problem (previously two writes, no transaction).

## Algorithms & complexity

### 1. Embedding generation (write path)
On save: one NIM embeddings call → `d`-dim vector persisted on the card.
- Time: `O(d)` to store; network-bound per call, **O(1) cards per save**. Backfill of existing rows is a stream, `O(n)` calls, bounded concurrency `c` (e.g. 8) ⇒ wall-clock `O(n/c)`.
- Space: `O(n·d)` vectors at rest.
- Failure handling: Effect `retry(Schedule.exponential)` with cap; embedding is idempotent (keyed by content hash) so retries don't duplicate.

### 2. Semantic search & find-similar (read path)
Query vector vs corpus.
- **Naive** brute-force cosine: `O(n·d)` per query — unacceptable as `n` grows.
- **Chosen:** HNSW (Hierarchical Navigable Small World) graph index in Surreal.
  - Build/insert: `O(log n)` amortized per vector ⇒ `O(n log n)` total.
  - Query (top-k ANN): `O(log n)` expected, with a small constant from `efSearch`.
  - Space: `O(n·d + n·M)` where `M` = max neighbors/node.
- Keyword fallback (FTS) stays `O(matching)` via the inverted index for exact-term needs and zero-embedding cards.

### 3. Semantic graph edge construction
Replace tag-overlap (currently `O(n²)` pairwise tag-set intersections, recomputed each request) with kNN over embeddings + explicit `RELATE` edges.
- For each node, query k nearest via HNSW: `O(n · log n)` total to build the semantic edge set (vs `O(n² · d)` naive all-pairs).
- Threshold by cosine ≥ τ to keep the graph sparse: `m = O(k·n)`, i.e. `O(n)` edges, not `O(n²)`.
- Edges persisted as `related` records ⇒ subsequent graph loads are a traversal, `O(n + m)`, not a recomputation.

### 4. Graph layout (force-directed)
d3-force already present. Naive N-body repulsion is `O(n²)` per tick.
- **Chosen:** Barnes-Hut approximation via `d3-quadtree` (already a dependency): build quadtree `O(n)`, approximate forces `O(n log n)` per tick ⇒ `O(t · n log n)` for the sim.
- Link + collision forces are `O(m)` and `O(n log n)` (quadtree) per tick respectively.
- Rendering: Canvas2D `O(n+m)` per frame; WebGL/Pixi batches draw calls; Three.js for 3D. Renderer pulls positions from the shared sim (one simulation, three projections).

### 5. Masonry layout
Greedy shortest-column placement.
- `O(n)` placement with a min-heap of column heights ⇒ `O(n log C)` for `C` columns (`C` small/constant ⇒ effectively `O(n)`). Virtualize off-screen cards to keep DOM nodes `O(viewport)`.

### 6. Chat-with-your-mind (RAG)
- Retrieve: top-k ANN `O(log n)`; assemble context `O(k·d_doc)`; one NIM chat completion (network-bound). End-to-end dominated by the LLM call, retrieval is sublinear.

### 7. Migration (Supabase → Surreal)
- Stream rows in pages of `p`: `O(n)` reads, `O(n)` writes, `O(n/c)` wall-clock with concurrency `c`; embeddings backfilled in the same pass when absent. Resumable by `created_at` cursor ⇒ crash-safe, no full restart.

## Effect.ts boundary
- One `SurrealLive` layer provides a connected client; handlers compose `Effect` programs and run them at the Nitro edge.
- Typed errors: `SurrealError | NimError | NotFound | ValidationError` in the error channel — no thrown surprises; the API maps them to status codes in one place.
- Concurrency for backfill/migration via `Effect.forEach(…, { concurrency: c })`; cancellation-safe.

## Trade-offs & alternatives considered
- **Files-as-truth (Obsidian model)** was considered and rejected by the user in favor of **DB-as-truth + high-fidelity export**: we get graph/vector power now and still guarantee ownership via lossless Markdown+asset export (`high-fidelity-export`).
- **Keep Pinecone**: rejected — Surreal HNSW removes a system and the two-store consistency burden.
- **MobX** for client state: rejected — redundant with Vue reactivity + Pinia; XState (discrete) + RxJS (continuous) + Effect (server IO) each own a disjoint layer.

## Open questions
- Final NIM embedding model id + its dimension `d` (sets the HNSW `DIMENSION`). Resolve against the NIM model catalog before schema is frozen.
- HNSW `M` / `efConstruction` / `efSearch` tuning targets (recall vs latency) once corpus size is known.
- Single-owner identity: signed local token vs Surreal record-level auth.

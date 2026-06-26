## Why

The current architecture relies on fire-and-forget Promises (`enrichCard({ ... }).then(...)`) for critical AI tasks (scraping, LLM summarization, embeddings). If the Nuxt server crashes or restarts, these computations are permanently lost. Furthermore, long-running tasks block standard execution flow, leading to race conditions and stalled states.

By introducing **Temporal.io** as our durable orchestration layer, we guarantee that every background computation picks up exactly where it left off. Combined with **Nuxt DevTools** for state inspection and **SurrealDB Cloud** (free tier) for persistent single-source-of-truth data, we create a resilient, production-ready local state environment without requiring heavy local Docker setups.

## What Changes

- **Temporal Workflow Orchestration**: Implement `@temporalio/client`, `worker`, and `workflow`. Migrate all AI enrichments into deterministic, retryable workflows.
- **Local Dev vs Cloud Backend**: Use SurrealDB Cloud for the database (no Docker) and a local Temporal server for orchestrating the Dev workflows.
- **Nuxt DevTools Integration**: Ensure Nuxt DevTools is fully utilized to inspect Pinia/XState changes triggered by Temporal workflow callbacks.

## Capabilities
- `durable-background-jobs`: Temporal workflows for AI enrichment that survive server restarts.
- `frictionless-local-state`: Dev environment seamlessly maps local processes to managed cloud data without Docker.

## Impact
- **Added deps**: `@temporalio/client`, `@temporalio/worker`, `@temporalio/workflow`, `@temporalio/activity`.
- **Server**: `server/api/save.post.ts` repointed to dispatch a Temporal workflow instead of awaiting an LLM.
- **Env**: `.env.example` updated to reflect free-tier cloud usage and local Temporal address.

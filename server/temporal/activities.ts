// Temporal activities run inside the standalone worker process (plain Node),
// NOT inside Nitro — so nothing here may touch Nuxt auto-imports
// (`useRuntimeConfig`, `createError`, the `getCardRepo` seam). We talk to
// SurrealDB by interpreting the repo's Effect programs against the live layer
// directly, and read all config from `process.env` (loaded in `worker.ts`).
//
// The worker is only ever dispatched to when SurrealDB is configured (see
// `save.post.ts`), so persistence here can assume a real Surreal connection.

import { Effect } from 'effect'
import { SurrealLive } from '../utils/surreal'
import { updateCard } from '../utils/surrealRepo'
import { enrichCard, type EnrichInput } from '../utils/nim'
import { scrapeOpenGraph, type ScrapedMeta } from '../utils/scrape'

const runBg = <A, E>(program: Effect.Effect<A, E, never>) =>
  Effect.runPromise(program)

export async function enrichCardActivity(input: EnrichInput) {
  // Throwing here is intentional: Temporal applies the workflow's retry policy.
  return enrichCard(input)
}

export async function scrapeCardActivity(url: string): Promise<ScrapedMeta> {
  return scrapeOpenGraph(url)
}

export async function updateCardActivity(
  id: string,
  patch: { title?: string; content?: string | null; tags?: string[]; image_url?: string | null }
) {
  await runBg(updateCard(id, patch).pipe(Effect.provide(SurrealLive)))
}

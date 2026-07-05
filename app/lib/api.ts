import { createClient } from '@mymind/api/client'
import type { Card } from '~/types'

// The one seam to the shared mymind-api backend. Every card/search/graph read
// and write in this shell goes through the typed Eden client built here — this
// repo holds zero database logic and zero hand-written DTOs; the types flow
// straight from the server's route schemas. Auth is one header: the caller's
// native-Surreal JWT, attached by createClient as `Authorization: Bearer <jwt>`.
export type MymindApi = ReturnType<typeof createClient>

export function createMymindApi(baseUrl: string, token?: string): MymindApi {
  return createClient(baseUrl, token)
}

// The card shape the API actually returns, derived from the client's own inferred
// types — no hand-maintained DTO can drift from the contract. SurrealDB omits
// unset `option<>` fields, so optionals may be absent OR null.
type CardsOk = NonNullable<Awaited<ReturnType<MymindApi['v1']['cards']['get']>>['data']>
export type ApiCard = CardsOk['cards'][number]

// Anti-corruption boundary: normalize one API card (absent/undefined optionals,
// extra embedding/enrichment_status fields) into the local `Card` the components
// expect. The server stays the single source of truth; every view stays unchanged.
export function toLocalCard(c: ApiCard): Card {
  return {
    id: c.id,
    user_id: c.user_id,
    type: c.type,
    title: c.title ?? null,
    content: c.content ?? null,
    url: c.url ?? null,
    image_url: c.image_url ?? null,
    tags: c.tags ?? [],
    metadata: c.metadata ?? {},
    created_at: c.created_at,
    updated_at: c.updated_at,
    deleted_at: c.deleted_at ?? null,
    archived_at: c.archived_at ?? null,
  }
}

import { Effect } from 'effect'
import { query, SurrealError, NotFound } from './surreal'
import type { Card, CardType } from '~/types'

const DEMO_USER = 'demo-user'

export function extractId(id: string): string {
  return id.startsWith('card:') ? id.substring(5) : id
}

export function mapCard(c: any): Card {
  return {
    id: typeof c.id === 'string' ? c.id : c.id?.id ?? String(c.id),
    user_id: c.owner ?? c.user_id ?? DEMO_USER,
    type: c.type,
    title: c.title ?? null,
    content: c.content ?? null,
    url: c.url ?? null,
    image_url: c.image_url ?? null,
    tags: Array.isArray(c.tags) ? c.tags : [],
    metadata: c.metadata ?? {},
    created_at: c.created_at ? new Date(c.created_at).toISOString() : new Date().toISOString(),
    updated_at: c.updated_at ? new Date(c.updated_at).toISOString() : new Date().toISOString(),
    deleted_at: c.deleted_at ? new Date(c.deleted_at).toISOString() : null,
    archived_at: c.archived_at ? new Date(c.archived_at).toISOString() : null
  }
}

export function listCards(opts: {
  view?: 'active' | 'archived' | 'deleted'
  type?: string
  tag?: string
  limit?: number
  offset?: number
}) {
  return Effect.gen(function* () {
    const view = opts.view ?? 'active'
    const limit = opts.limit ?? 50
    const offset = opts.offset ?? 0

    let filter = ''
    if (view === 'deleted') {
      filter = 'deleted_at IS NOT NONE'
    } else if (view === 'archived') {
      filter = 'deleted_at IS NONE AND archived_at IS NOT NONE'
    } else {
      filter = 'deleted_at IS NONE AND archived_at IS NONE'
    }

    if (opts.type) filter += ` AND type = $type`
    if (opts.tag) filter += ` AND $tag IN tags`

    const q = `
      SELECT * FROM card WHERE ${filter} ORDER BY created_at DESC LIMIT $limit START $offset;
      SELECT count() FROM card WHERE ${filter} GROUP ALL;
    `
    const bindings: Record<string, unknown> = {
      limit,
      offset,
      type: opts.type,
      tag: opts.tag
    }

    const res = yield* query<[any[], Array<{ count: number }>]>(q, bindings)
    const cards = (res[0] || []).map(mapCard)
    const total = res[1]?.[0]?.count || 0
    return { cards, total }
  })
}

export function getCard(id: string) {
  return Effect.gen(function* () {
    const cleanId = extractId(id)
    const res = yield* query<[any[]]>('SELECT * FROM type::thing("card", $id)', { id: cleanId })
    const card = res[0]?.[0]
    if (!card) {
      yield* Effect.fail(new NotFound({ what: `Card ${id}` }))
    }
    return mapCard(card)
  })
}

export function insertCard(input: {
  type: CardType
  url?: string | null
  title?: string | null
  content?: string | null
  image_url?: string | null
  metadata?: Record<string, unknown>
}) {
  return Effect.gen(function* () {
    const id = Date.now().toString(36)
    const res = yield* query<[any[]]>(`
      CREATE type::thing("card", $id) CONTENT {
        owner: $owner,
        type: $type,
        url: $url,
        title: $title,
        content: $content,
        image_url: $image_url,
        tags: [],
        metadata: $metadata,
        created_at: time::now(),
        updated_at: time::now()
      }
    `, {
      id,
      owner: DEMO_USER,
      type: input.type,
      url: input.url ?? null,
      title: input.title ?? null,
      content: input.content ?? null,
      image_url: input.image_url ?? null,
      metadata: input.metadata ?? {}
    })
    const card = res[0]?.[0]
    if (!card) {
      yield* Effect.fail(new SurrealError({ cause: 'Insert returned no card' }))
    }
    return mapCard(card)
  })
}

export function updateCard(id: string, patch: { title?: string | null; tags?: string[]; content?: string | null; image_url?: string | null }) {
  return Effect.gen(function* () {
    const cleanId = extractId(id)
    // First verify if card exists
    yield* getCard(cleanId)

    // `updated_at` must call the SurrealQL function, not be bound as a literal
    // string — keep it as a raw SET fragment; bind only user-supplied values.
    const fields = ['updated_at = time::now()']
    const bindings: Record<string, unknown> = { id: cleanId }
    if (patch.title !== undefined) { fields.push('title = $title'); bindings.title = patch.title }
    if (patch.tags !== undefined) { fields.push('tags = $tags'); bindings.tags = patch.tags }
    if (patch.content !== undefined) { fields.push('content = $content'); bindings.content = patch.content }
    if (patch.image_url !== undefined) { fields.push('image_url = $image_url'); bindings.image_url = patch.image_url }

    yield* query(`UPDATE type::thing("card", $id) SET ${fields.join(', ')}`, bindings)
  })
}

export function softDeleteCard(id: string) {
  return Effect.gen(function* () {
    const cleanId = extractId(id)
    yield* getCard(cleanId)
    yield* query(`UPDATE type::thing("card", $id) SET deleted_at = time::now()`, { id: cleanId })
  })
}

export function archiveCard(id: string) {
  return Effect.gen(function* () {
    const cleanId = extractId(id)
    yield* getCard(cleanId)
    yield* query(`UPDATE type::thing("card", $id) SET archived_at = time::now()`, { id: cleanId })
  })
}

export function restoreCard(id: string) {
  return Effect.gen(function* () {
    const cleanId = extractId(id)
    yield* getCard(cleanId)
    yield* query(`UPDATE type::thing("card", $id) SET deleted_at = NONE, archived_at = NONE`, { id: cleanId })
  })
}

export function searchCards(q: string) {
  return Effect.gen(function* () {
    const res = yield* query<[any[]]>(`
      SELECT * FROM card 
      WHERE deleted_at IS NONE AND 
      (string::lowercase(title) CONTAINS string::lowercase($q) OR string::lowercase(content) CONTAINS string::lowercase($q) OR $q IN tags)
      ORDER BY created_at DESC LIMIT 30
    `, { q })
    return (res[0] || []).map(mapCard)
  })
}

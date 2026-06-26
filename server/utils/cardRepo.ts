import type { Card, CardType } from '~/types'
import { getSupabaseAdmin } from './supabase'
import { buildDemoCards } from './demoSeed'

// ─────────────────────────────────────────────────────────────────────────
// CardRepo — the data-layer seam.
//
// Every server handler talks to this interface, never to a database directly.
// Two implementations sit behind it:
//   • supabaseRepo — the live store (current production path)
//   • demoRepo     — a seeded in-memory store for the credential-free demo
//
// Selection is automatic: no Supabase creds (or DEMO_MODE=true) → demo. This is
// also the exact seam the planned SurrealDB kernel slots into — swapping the
// store is a new implementation here, zero handler changes. See openspec/.
// ─────────────────────────────────────────────────────────────────────────

const DEMO_USER = 'demo-user'

export type CardView = 'active' | 'archived' | 'deleted'

export interface ListOpts {
  view?: CardView
  type?: string
  tag?: string
  limit?: number
  offset?: number
}

export interface InsertInput {
  type: CardType
  url?: string | null
  title?: string | null
  content?: string | null
  image_url?: string | null
  metadata?: Record<string, unknown>
}

export type CardPatch = Partial<Pick<Card, 'title' | 'tags' | 'content'>>

export interface CardRepo {
  readonly mode: 'supabase' | 'demo' | 'surreal'
  list(opts: ListOpts): Promise<{ cards: Card[]; total: number }>
  get(id: string): Promise<Card | null>
  insert(input: InsertInput): Promise<Card>
  update(id: string, patch: CardPatch): Promise<void>
  softDelete(id: string): Promise<void>
  archive(id: string): Promise<void>
  restore(id: string): Promise<void>
  search(q: string): Promise<Card[]>
}

// ── Selection ────────────────────────────────────────────────────────────

function supabaseConfigured(): boolean {
  const config = useRuntimeConfig()
  const url = process.env.SUPABASE_URL || config.public.supabaseUrl
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || config.public.supabaseAnonKey
  return Boolean(url && key)
}

function demoForced(): boolean {
  const v = process.env.DEMO_MODE
  return v === '1' || v === 'true'
}

function surrealConfigured(): boolean {
  const config = useRuntimeConfig()
  const url = process.env.SURREAL_URL || config.surrealUrl
  return Boolean(url)
}

export function getCardRepo(): CardRepo {
  if (demoForced()) return demoRepo
  if (surrealConfigured()) return surrealRepo
  if (supabaseConfigured()) return supabaseRepo
  return demoRepo
}

import { query, runSurreal } from './surreal'

const surrealRepo: CardRepo = {
  mode: 'surreal',

  async list({ view = 'active', type, tag, limit = 50, offset = 0 }) {
    let filter = ''
    if (view === 'deleted') filter = 'deleted_at IS NOT NONE'
    else if (view === 'archived') filter = 'deleted_at IS NONE AND archived_at IS NOT NONE'
    else filter = 'deleted_at IS NONE AND archived_at IS NONE'

    if (type) filter += ` AND type = $type`
    if (tag) filter += ` AND $tag IN tags`

    const q = `
      SELECT * FROM card WHERE ${filter} ORDER BY created_at DESC LIMIT $limit START $offset;
      SELECT count() FROM card WHERE ${filter} GROUP ALL;
    `
    const res = await runSurreal(query<[Card[], Array<{count: number}>]>(q, { type, tag, limit, offset }))
    const cards = res[0] || []
    const total = res[1]?.[0]?.count || 0
    return { cards, total }
  },

  async get(id) {
    const res = await runSurreal(query<[Card[]]>('SELECT * FROM type::thing("card", $id)', { id }))
    return res[0]?.[0] || null
  },

  async insert(input) {
    const id = Date.now().toString(36)
    const res = await runSurreal(query<[Card[]]>(`
      CREATE type::thing("card", $id) CONTENT {
        user_id: $user_id,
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
      user_id: DEMO_USER,
      type: input.type,
      url: input.url ?? null,
      title: input.title ?? null,
      content: input.content ?? null,
      image_url: input.image_url ?? null,
      metadata: input.metadata ?? {}
    }))
    return res[0][0]
  },

  async update(id, patch) {
    const row: Record<string, unknown> = { updated_at: 'time::now()' }
    if (patch.title !== undefined) row.title = patch.title
    if (patch.tags !== undefined) row.tags = patch.tags
    if (patch.content !== undefined) row.content = patch.content
    
    // Build update string dynamically
    const sets = Object.keys(row).map(k => `${k} = $${k}`).join(', ')
    await runSurreal(query(`UPDATE type::thing("card", $id) SET ${sets}`, { id, ...row }))
  },

  async softDelete(id) {
    await runSurreal(query(`UPDATE type::thing("card", $id) SET deleted_at = time::now()`, { id }))
  },

  async archive(id) {
    await runSurreal(query(`UPDATE type::thing("card", $id) SET archived_at = time::now()`, { id }))
  },

  async restore(id) {
    await runSurreal(query(`UPDATE type::thing("card", $id) SET deleted_at = NONE, archived_at = NONE`, { id }))
  },

  async search(q) {
    const res = await runSurreal(query<[Card[]]>(`
      SELECT * FROM card 
      WHERE deleted_at IS NONE AND 
      (string::lowercase(title) CONTAINS string::lowercase($q) OR string::lowercase(content) CONTAINS string::lowercase($q) OR $q IN tags)
      ORDER BY created_at DESC LIMIT 30
    `, { q }))
    return res[0] || []
  }
}

// ── Supabase implementation ────────────────────────────────────────────────

const supabaseRepo: CardRepo = {
  mode: 'supabase',

  async list({ view = 'active', type, tag, limit = 50, offset = 0 }) {
    const db = getSupabaseAdmin()
    let q = db.from('cards').select('*', { count: 'exact' })
      .eq('user_id', DEMO_USER)
      .order('created_at', { ascending: false })

    if (view === 'deleted') q = q.not('deleted_at', 'is', null)
    else if (view === 'archived') q = q.is('deleted_at', null).not('archived_at', 'is', null)
    else q = q.is('deleted_at', null).is('archived_at', null)

    if (type) q = q.eq('type', type)
    if (tag) q = q.contains('tags', [tag])
    q = q.range(offset, offset + limit - 1)

    const { data, error, count } = await q
    if (error) throw createError({ statusCode: 500, message: error.message })
    return { cards: (data ?? []) as Card[], total: count ?? 0 }
  },

  async get(id) {
    const db = getSupabaseAdmin()
    const { data } = await db.from('cards').select('*').eq('id', id).eq('user_id', DEMO_USER).maybeSingle()
    return (data as Card) ?? null
  },

  async insert(input) {
    const db = getSupabaseAdmin()
    const { data, error } = await db.from('cards').insert({
      user_id: DEMO_USER,
      type: input.type,
      url: input.url ?? null,
      title: input.title ?? null,
      content: input.content ?? null,
      image_url: input.image_url ?? null,
      tags: [],
      metadata: input.metadata ?? {}
    }).select('*').single()
    if (error || !data) throw createError({ statusCode: 500, message: error?.message ?? 'Insert failed' })
    return data as Card
  },

  async update(id, patch) {
    const db = getSupabaseAdmin()
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (patch.title !== undefined) row.title = patch.title
    if (patch.tags !== undefined) row.tags = patch.tags
    if (patch.content !== undefined) row.content = patch.content
    const { error } = await db.from('cards').update(row).eq('id', id).eq('user_id', DEMO_USER)
    if (error) throw createError({ statusCode: 500, message: error.message })
  },

  async softDelete(id) {
    const db = getSupabaseAdmin()
    const { error } = await db.from('cards').update({ deleted_at: new Date().toISOString() }).eq('id', id).eq('user_id', DEMO_USER)
    if (error) throw createError({ statusCode: 500, message: error.message })
  },

  async archive(id) {
    const db = getSupabaseAdmin()
    const { error } = await db.from('cards').update({ archived_at: new Date().toISOString() }).eq('id', id).eq('user_id', DEMO_USER)
    if (error) throw createError({ statusCode: 500, message: error.message })
  },

  async restore(id) {
    const db = getSupabaseAdmin()
    const { error } = await db.from('cards').update({ deleted_at: null, archived_at: null }).eq('id', id).eq('user_id', DEMO_USER)
    if (error) throw createError({ statusCode: 500, message: error.message })
  },

  async search(q) {
    const db = getSupabaseAdmin()
    const { data, error } = await db.from('cards').select('*')
      .eq('user_id', DEMO_USER).is('deleted_at', null)
      .or(`title.ilike.%${q}%,content.ilike.%${q}%`)
      .order('created_at', { ascending: false }).limit(30)
    if (error) throw createError({ statusCode: 500, message: error.message })
    return (data ?? []) as Card[]
  }
}

// ── Demo (in-memory) implementation ────────────────────────────────────────
// Module-level store: persists across requests within a running process (dev),
// resets to the seed on cold starts (serverless). Reads are always populated;
// writes are best-effort and non-durable — exactly right for a public demo.

let _store: Card[] | null = null
function store(): Card[] {
  if (!_store) _store = buildDemoCards()
  return _store
}

function byNewest(a: Card, b: Card) {
  return b.created_at.localeCompare(a.created_at)
}

const demoRepo: CardRepo = {
  mode: 'demo',

  async list({ view = 'active', type, tag, limit = 50, offset = 0 }) {
    let rows = store().filter((c) => {
      if (view === 'deleted') return c.deleted_at !== null
      if (view === 'archived') return c.deleted_at === null && c.archived_at !== null
      return c.deleted_at === null && c.archived_at === null
    })
    if (type) rows = rows.filter(c => c.type === type)
    if (tag) rows = rows.filter(c => c.tags.includes(tag))
    rows = rows.sort(byNewest)
    const total = rows.length
    return { cards: rows.slice(offset, offset + limit), total }
  },

  async get(id) {
    return store().find(c => c.id === id) ?? null
  },

  async insert(input) {
    const now = new Date().toISOString()
    const card: Card = {
      id: `demo-new-${store().length + 1}-${Date.now().toString(36)}`,
      user_id: DEMO_USER,
      type: input.type,
      title: input.title ?? null,
      content: input.content ?? null,
      url: input.url ?? null,
      image_url: input.image_url ?? null,
      tags: [],
      metadata: input.metadata ?? {},
      created_at: now,
      updated_at: now,
      deleted_at: null,
      archived_at: null
    }
    store().push(card)
    return card
  },

  async update(id, patch) {
    const c = store().find(x => x.id === id)
    if (!c) return
    if (patch.title !== undefined) c.title = patch.title
    if (patch.tags !== undefined) c.tags = patch.tags
    if (patch.content !== undefined) c.content = patch.content
    c.updated_at = new Date().toISOString()
  },

  async softDelete(id) {
    const c = store().find(x => x.id === id)
    if (c) c.deleted_at = new Date().toISOString()
  },

  async archive(id) {
    const c = store().find(x => x.id === id)
    if (c) c.archived_at = new Date().toISOString()
  },

  async restore(id) {
    const c = store().find(x => x.id === id)
    if (c) { c.deleted_at = null; c.archived_at = null }
  },

  async search(q) {
    const needle = q.toLowerCase()
    return store()
      .filter(c => c.deleted_at === null)
      .filter(c => (c.title ?? '').toLowerCase().includes(needle) || (c.content ?? '').toLowerCase().includes(needle) || c.tags.some(t => t.includes(needle)))
      .sort(byNewest)
      .slice(0, 30)
  }
}

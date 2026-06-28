import type { Card, CardType } from '~/types'
import { buildDemoCards } from './demoSeed'

// ─────────────────────────────────────────────────────────────────────────
// CardRepo — the data-layer seam.
//
// Every server handler talks to this interface, never to a database directly.
// Three implementations sit behind it:
//   • surrealRepo  — the pivot-target store (SurrealDB Cloud/self-hosted)
//   • supabaseRepo — the live store today (shared Supabase project)
//   • demoRepo     — a seeded in-memory store for the credential-free demo
//
// Selection is automatic and ordered: Surreal wins once SURREAL_URL is set
// (so the future cutover is just an env var), else Supabase when its env is
// present, else the demo seed.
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

export type CardPatch = Partial<Pick<Card, 'title' | 'tags' | 'content' | 'image_url'>>

export interface CardRepo {
  readonly mode: 'demo' | 'surreal' | 'supabase'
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

function demoForced(): boolean {
  const v = process.env.DEMO_MODE
  return v === '1' || v === 'true'
}

export function surrealConfigured(): boolean {
  const config = useRuntimeConfig()
  const url = process.env.SURREAL_URL || config.surrealUrl
  return Boolean(url)
}

export function supabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (url && key) return true
  try {
    const config = useRuntimeConfig()
    return Boolean(config.supabaseUrl && config.supabaseServiceRoleKey)
  } catch {
    return false
  }
}

export function getCardRepo(): CardRepo {
  if (demoForced()) return demoRepo
  if (surrealConfigured()) return surrealRepo
  if (supabaseConfigured()) return supabaseRepo
  return demoRepo
}

import { runSurreal } from './surreal'
import { supabaseRepo } from './supabaseRepo'
import {
  listCards,
  getCard,
  insertCard,
  updateCard,
  softDeleteCard,
  archiveCard,
  restoreCard,
  searchCards
} from './surrealRepo'

const surrealRepo: CardRepo = {
  mode: 'surreal',

  async list(opts) {
    return runSurreal(listCards(opts))
  },

  async get(id) {
    try {
      return await runSurreal(getCard(id))
    } catch {
      return null
    }
  },

  async insert(input) {
    return runSurreal(insertCard(input))
  },

  async update(id, patch) {
    await runSurreal(updateCard(id, patch))
  },

  async softDelete(id) {
    await runSurreal(softDeleteCard(id))
  },

  async archive(id) {
    await runSurreal(archiveCard(id))
  },

  async restore(id) {
    await runSurreal(restoreCard(id))
  },

  async search(q) {
    return runSurreal(searchCards(q))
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
    if (patch.image_url !== undefined) c.image_url = patch.image_url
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

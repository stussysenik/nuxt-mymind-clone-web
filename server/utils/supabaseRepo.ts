// Supabase (PostgREST) implementation of the CardRepo seam.
//
// This is the live store today: it points at the shared Supabase project the
// Next.js variant also writes to, so the Nuxt app shows the SAME real cards.
// getCardRepo() selects it automatically when Supabase env is present and
// SURREAL_URL is not (see cardRepo.ts) — so the eventual Surreal cutover is
// just an env var, never a code change.
//
// Server-only: uses the service-role key (RLS bypass) and only ever runs inside
// Nitro, where `createError` is auto-imported.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Card, CardType } from '~/types'
import type { CardRepo, ListOpts, InsertInput, CardPatch } from './cardRepo'

const DEMO_USER = 'demo-user'

// Columns the Card shape needs. The table carries extras (embedding,
// *_confidence, *_edited_at) we deliberately don't surface.
const COLUMNS =
  'id,user_id,type,title,content,url,image_url,tags,metadata,created_at,updated_at,deleted_at,archived_at'

// Resolve config from raw env (Nitro) with a runtimeConfig fallback, mirroring
// nim.ts so the same module is robust regardless of how env is surfaced.
function config(): { url: string; key: string } {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (url && key) return { url, key }
  try {
    const c = useRuntimeConfig()
    return { url: (c.supabaseUrl as string) || url || '', key: (c.supabaseServiceRoleKey as string) || key || '' }
  } catch {
    return { url: url ?? '', key: key ?? '' }
  }
}

// One client per server process, created lazily so demo mode never touches it.
let _client: SupabaseClient | null = null
function client(): SupabaseClient {
  if (!_client) {
    const { url, key } = config()
    _client = createClient(url, key, { auth: { persistSession: false } })
  }
  return _client
}

function fail(error: unknown): never {
  throw createError({ statusCode: 502, statusMessage: 'SupabaseError', data: error })
}

function mapCard(r: Record<string, any>): Card {
  return {
    id: r.id,
    user_id: r.user_id ?? DEMO_USER,
    type: r.type as CardType,
    title: r.title ?? null,
    content: r.content ?? null,
    url: r.url ?? null,
    image_url: r.image_url ?? null,
    tags: Array.isArray(r.tags) ? r.tags : [],
    metadata: r.metadata ?? {},
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at ?? null,
    archived_at: r.archived_at ?? null
  }
}

const now = () => new Date().toISOString()

export const supabaseRepo: CardRepo = {
  mode: 'supabase',

  async list({ view = 'active', type, tag, limit = 50, offset = 0 }: ListOpts) {
    let q = client().from('cards').select(COLUMNS, { count: 'exact' })
    if (view === 'deleted') {
      q = q.not('deleted_at', 'is', null)
    } else if (view === 'archived') {
      q = q.is('deleted_at', null).not('archived_at', 'is', null)
    } else {
      q = q.is('deleted_at', null).is('archived_at', null)
    }
    if (type) q = q.eq('type', type)
    if (tag) q = q.contains('tags', [tag])

    const { data, count, error } = await q
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)
    if (error) fail(error)
    return { cards: (data ?? []).map(mapCard), total: count ?? 0 }
  },

  async get(id) {
    const { data, error } = await client().from('cards').select(COLUMNS).eq('id', id).maybeSingle()
    if (error) return null
    return data ? mapCard(data) : null
  },

  async insert(input: InsertInput) {
    const { data, error } = await client()
      .from('cards')
      .insert({
        user_id: DEMO_USER,
        type: input.type,
        url: input.url ?? null,
        title: input.title ?? null,
        content: input.content ?? null,
        image_url: input.image_url ?? null,
        tags: [],
        metadata: input.metadata ?? {}
      })
      .select(COLUMNS)
      .single()
    if (error) fail(error)
    return mapCard(data!)
  },

  async update(id, patch: CardPatch) {
    const fields: Record<string, unknown> = { updated_at: now() }
    if (patch.title !== undefined) fields.title = patch.title
    if (patch.tags !== undefined) fields.tags = patch.tags
    if (patch.content !== undefined) fields.content = patch.content
    if (patch.image_url !== undefined) fields.image_url = patch.image_url
    const { error } = await client().from('cards').update(fields).eq('id', id)
    if (error) fail(error)
  },

  async softDelete(id) {
    const { error } = await client().from('cards').update({ deleted_at: now() }).eq('id', id)
    if (error) fail(error)
  },

  async archive(id) {
    const { error } = await client().from('cards').update({ archived_at: now() }).eq('id', id)
    if (error) fail(error)
  },

  async restore(id) {
    const { error } = await client().from('cards').update({ deleted_at: null, archived_at: null }).eq('id', id)
    if (error) fail(error)
  },

  async search(q) {
    const needle = q.replace(/[%,]/g, ' ')
    const { data, error } = await client()
      .from('cards')
      .select(COLUMNS)
      .is('deleted_at', null)
      .or(`title.ilike.%${needle}%,content.ilike.%${needle}%`)
      .order('created_at', { ascending: false })
      .limit(30)
    if (error) fail(error)
    return (data ?? []).map(mapCard)
  }
}

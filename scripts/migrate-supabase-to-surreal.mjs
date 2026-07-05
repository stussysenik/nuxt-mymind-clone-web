#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────
// Supabase → SurrealDB one-shot migration.
//
// Reads the latest backups/supabase-cards-*.json (made by backup-supabase.mjs)
// and writes every row into Surreal's `card` table — PRESERVING the original id
// and timestamps, so /api/cards/[id] links stay stable and history is intact.
//
// Connection uses the SAME env contract as server/utils/surreal.ts:
//   SURREAL_URL, SURREAL_NS (default mymind), SURREAL_DB (default mymind),
//   auth = SURREAL_TOKEN  OR  SURREAL_USER + SURREAL_PASS
//
//   node scripts/migrate-supabase-to-surreal.mjs --dry     # validate mapping, no DB
//   node scripts/migrate-supabase-to-surreal.mjs           # migrate
//   node scripts/migrate-supabase-to-surreal.mjs --wipe    # DELETE card; then migrate
//
// Apply surreal/schema.surql FIRST. Embeddings are intentionally NOT migrated
// (the source has none) — backfill via NIM separately, then enable the HNSW index.
// ─────────────────────────────────────────────────────────────────────────

import { readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DRY = process.argv.includes('--dry')
const WIPE = process.argv.includes('--wipe')
const BATCH = 500
const DEMO_USER = 'demo-user'

// Surreal's `card.type` is a free string, but the app's CardType union + UI meta
// don't know 'website' — fold it into the nearest known type so it renders.
const TYPE_FIX = { website: 'article' }

function readEnv() {
  const out = {}
  try {
    for (const line of readFileSync(resolve(ROOT, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch { /* none */ }
  return out
}

function latestBackup() {
  const arg = process.argv.find(a => a.endsWith('.json'))
  if (arg) return resolve(ROOT, arg)
  const files = readdirSync(resolve(ROOT, 'backups')).filter(f => /^supabase-cards-.*\.json$/.test(f)).sort()
  if (!files.length) throw new Error('No backups/supabase-cards-*.json — run backup-supabase.mjs first')
  return resolve(ROOT, 'backups', files.at(-1))
}

// Supabase row → the exact whitelisted shape surrealRepo.mapCard reads back.
// Null deleted_at/archived_at are OMITTED (SCHEMAFULL option<datetime> wants the
// field absent/NONE, not JS null). Only schema-defined fields are sent.
function toRecord(r, RecordId) {
  const rec = {
    id: new RecordId('card', r.id),
    owner: r.user_id ?? DEMO_USER,
    type: TYPE_FIX[r.type] ?? r.type,
    url: r.url ?? null,
    title: r.title ?? null,
    content: r.content ?? null,
    image_url: r.image_url ?? null,
    tags: Array.isArray(r.tags) ? r.tags : [],
    metadata: r.metadata ?? {},
    created_at: r.created_at ? new Date(r.created_at) : new Date(),
    updated_at: r.updated_at ? new Date(r.updated_at) : new Date()
  }
  if (r.deleted_at) rec.deleted_at = new Date(r.deleted_at)
  if (r.archived_at) rec.archived_at = new Date(r.archived_at)
  return rec
}

const env = readEnv()
const file = latestBackup()
const { rows, count } = JSON.parse(readFileSync(file, 'utf8'))
console.log(`source: ${file.replace(ROOT + '/', '')} (${count ?? rows.length} rows)`)

// --- Dry run: validate the mapping, no DB connection, no SDK needed ---
if (DRY) {
  const { RecordId } = await import('surrealdb')
  const fixes = {}
  let withDeleted = 0, withArchived = 0
  const sample = toRecord(rows[0], RecordId)
  for (const r of rows) {
    if (TYPE_FIX[r.type]) fixes[r.type] = (fixes[r.type] || 0) + 1
    if (r.deleted_at) withDeleted++
    if (r.archived_at) withArchived++
  }
  console.log('DRY RUN — mapping only, nothing written.')
  console.log('  type normalizations:', JSON.stringify(fixes))
  console.log('  soft-deleted rows:', withDeleted, '| archived rows:', withArchived)
  console.log('  sample record:', JSON.stringify(sample, (k, v) => v instanceof Date ? v.toISOString() : (typeof v === 'object' && v?.tb ? `${v.tb}:${v.id}` : v), 2).slice(0, 600))
  process.exit(0)
}

// --- Real migration ---
const url = env.SURREAL_URL
if (!url) { console.error('SURREAL_URL not set in .env — provision Surreal Cloud first.'); process.exit(1) }
const auth = env.SURREAL_TOKEN ? env.SURREAL_TOKEN
  : (env.SURREAL_USER && env.SURREAL_PASS) ? { username: env.SURREAL_USER, password: env.SURREAL_PASS }
  : undefined

const { Surreal, RecordId } = await import('surrealdb')
const db = new Surreal()
await db.connect(url, {
  namespace: env.SURREAL_NS ?? 'mymind',
  database: env.SURREAL_DB ?? 'mymind',
  authentication: auth
})
console.log(`connected: ${url} ns=${env.SURREAL_NS ?? 'mymind'} db=${env.SURREAL_DB ?? 'mymind'}`)

if (WIPE) { await db.query('DELETE card'); console.log('wiped existing card table') }

const records = rows.map(r => toRecord(r, RecordId))
let done = 0
for (let i = 0; i < records.length; i += BATCH) {
  const chunk = records.slice(i, i + BATCH)
  await db.insert('card', chunk)
  done += chunk.length
  process.stdout.write(`\r  inserted ${done}/${records.length}`)
}
process.stdout.write('\n')

const [counted] = await db.query('SELECT count() FROM card GROUP ALL')
console.log('✓ migration complete. card count in Surreal:', counted?.[0]?.count ?? '(unknown)')
await db.close()

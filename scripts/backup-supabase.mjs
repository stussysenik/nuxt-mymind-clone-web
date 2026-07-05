#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────
// Supabase → JSON snapshot. The "business provisioning history" copy of the
// cards table: a frozen, point-in-time export kept BEFORE the SurrealDB cutover
// (and re-runnable any time as a durable backup of the live store).
//
// Read-only on Supabase (service-role key, no writes). Writes a timestamped
// file under backups/ (gitignored). Pages through the whole table via Range
// headers so it captures every row, not just the first 1000.
//
//   node scripts/backup-supabase.mjs
// ─────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Minimal .env reader — no dependency on the Nuxt runtime.
function readEnv() {
  const out = {}
  try {
    for (const line of readFileSync(resolve(ROOT, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch { /* no .env */ }
  return out
}

const env = readEnv()
const URL = env.SUPABASE_URL
const KEY = env.SUPABASE_SERVICE_ROLE_KEY
if (!URL || !KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

const TABLE = process.argv[2] || 'cards'
const PAGE = 1000
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` }

async function fetchAll() {
  const rows = []
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(`${URL}/rest/v1/${TABLE}?select=*&order=created_at.asc`, {
      headers: { ...headers, Range: `${offset}-${offset + PAGE - 1}`, Prefer: 'count=exact' }
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`)
    const batch = await res.json()
    rows.push(...batch)
    const total = Number((res.headers.get('content-range') || '').split('/')[1] || rows.length)
    process.stdout.write(`\r  fetched ${rows.length}/${total}`)
    if (batch.length < PAGE || rows.length >= total) break
  }
  process.stdout.write('\n')
  return rows
}

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
const rows = await fetchAll()
mkdirSync(resolve(ROOT, 'backups'), { recursive: true })
const file = resolve(ROOT, `backups/supabase-${TABLE}-${stamp}.json`)
const payload = {
  source: URL,
  table: TABLE,
  exported_at: new Date().toISOString(),
  count: rows.length,
  rows
}
writeFileSync(file, JSON.stringify(payload, null, 2))
console.log(`✓ ${rows.length} rows → ${file.replace(ROOT + '/', '')}`)

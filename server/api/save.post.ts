import type { SaveCardRequest, SaveCardResponse, CardType } from '~/types'
import type { Client } from '@temporalio/client'
import { getCardRepo, surrealConfigured, type CardRepo } from '../utils/cardRepo'
import { enrichCard } from '../utils/nim'
import { scrapeOpenGraph } from '../utils/scrape'

const URL_TYPE_MAP: Record<string, CardType> = {
  'youtube.com': 'video',
  'youtu.be': 'video',
  'tiktok.com': 'video',
  'twitter.com': 'social',
  'x.com': 'social',
  'instagram.com': 'social',
  'reddit.com': 'social',
  'linkedin.com': 'social',
  'goodreads.com': 'book',
  'amazon.com': 'product',
  'spotify.com': 'audio',
  'pinterest.com': 'image'
}

function detectType(url?: string | null, explicit?: CardType): CardType {
  if (explicit) return explicit
  if (!url) return 'note'
  try {
    const host = new URL(url).hostname.replace('www.', '')
    for (const [domain, type] of Object.entries(URL_TYPE_MAP)) {
      if (host.includes(domain)) return type
    }
  } catch {}
  return 'article'
}

// One Temporal client per server process, reused across saves. Lazily created
// and dynamically imported so demo mode never loads the SDK. Reset to null on
// failure so the next save retries the connection.
let temporalClient: Promise<Client> | null = null
async function getTemporalClient(): Promise<Client> {
  if (!temporalClient) {
    temporalClient = (async () => {
      // Indirect specifier + vite-ignore: keep the Temporal SDK out of the Nitro
      // bundle entirely. It's only reachable on the durable Surreal path, and its
      // compiled CJS uses extensionless imports that break when bundled as ESM.
      const mod = '@temporalio/client'
      const { Connection, Client } = await import(/* @vite-ignore */ mod)
      const address = process.env.TEMPORAL_ADDRESS || 'localhost:7233'
      const connection = await Connection.connect({ address })
      return new Client({ connection })
    })()
  }
  return temporalClient
}

type EnrichArgs = { url?: string | null; title?: string | null; text?: string | null; type: CardType }

// In-process enrichment for demo mode or when Temporal is unreachable. Runs
// fire-and-forget so the save response stays fast (optimistic UI). For URL saves
// it first scrapes Open Graph metadata, so a real thumbnail and a human title
// land on the card — the AI summary then enriches on top of that.
async function enrichInline(repo: CardRepo, cardId: string, input: EnrichArgs) {
  try {
    const scraped = input.url ? await scrapeOpenGraph(input.url) : null
    const enriched = await enrichCard({
      ...input,
      title: input.title ?? scraped?.title ?? null,
      text: input.text ?? scraped?.description ?? null
    })
    await repo.update(cardId, {
      title: enriched.title,
      content: enriched.summary || scraped?.description || (input.text ?? null),
      tags: enriched.tags,
      // Only write an image when we actually found one — never clobber a
      // user-provided thumbnail with null.
      ...(scraped?.image ? { image_url: scraped.image } : {})
    })
  } catch (err) {
    console.error('Inline enrichment failed:', err)
  }
}

export default defineEventHandler(async (event) => {
  const body = await readBody<SaveCardRequest>(event)
  const type = detectType(body.url, body.type)
  const repo = getCardRepo()

  // Optimistic insert — return fast, enrich in the background.
  const card = await repo.insert({
    type,
    url: body.url ?? null,
    title: body.title ?? null,
    content: body.text ?? null,
    image_url: body.image_url ?? null,
    metadata: { source: body.source ?? 'web' }
  })

  const input: EnrichArgs = { url: body.url ?? null, title: body.title ?? null, text: body.text ?? null, type }

  // Durable path: with SurrealDB as the live store, hand enrichment to Temporal
  // so it survives restarts. The worker writes back to the same Surreal record.
  // Demo mode (in-memory, single process) or an unreachable Temporal server
  // falls back to in-process enrichment so saving always works.
  if (surrealConfigured()) {
    try {
      const client = await getTemporalClient()
      await client.workflow.start('processCardWorkflow', {
        taskQueue: 'mymind-queue',
        workflowId: `enrich-card-${card.id}-${Date.now()}`,
        args: [card.id, input]
      })
    } catch (err) {
      console.error('Temporal dispatch failed — enriching inline:', err)
      temporalClient = null
      void enrichInline(repo, card.id, input)
    }
  } else {
    void enrichInline(repo, card.id, input)
  }

  return { id: card.id, status: 'enriching' } satisfies SaveCardResponse
})

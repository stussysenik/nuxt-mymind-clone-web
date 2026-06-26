import type { SaveCardRequest, SaveCardResponse, CardType } from '~/types'
import { Connection, Client } from '@temporalio/client'
import { enrichCard } from '../utils/nim'
import { getCardRepo } from '../utils/cardRepo'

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
  }
  catch {}
  return 'article'
}

export default defineEventHandler(async (event) => {
  const body = await readBody<SaveCardRequest>(event)
  const repo = getCardRepo()
  const type = detectType(body.url, body.type)

  // Optimistic insert — return fast, enrich in background.
  const card = await repo.insert({
    type,
    url: body.url ?? null,
    title: body.title ?? null,
    content: body.text ?? null,
    image_url: body.image_url ?? null,
    metadata: { source: body.source ?? 'web' }
  })

  // Background enrichment — resilient via Temporal.io Workflow
  try {
    const address = process.env.TEMPORAL_ADDRESS || 'localhost:7233'
    const connection = await Connection.connect({ address })
    const client = new Client({ connection })
    
    await client.workflow.start('processCardWorkflow', {
      taskQueue: 'mymind-queue',
      workflowId: `enrich-card-${card.id}-${Date.now()}`,
      args: [card.id, { url: body.url, title: body.title, text: body.text, type }],
    })
  } catch (err) {
    console.error('Failed to dispatch Temporal workflow:', err)
  }

  return { id: card.id, status: 'enriching' } satisfies SaveCardResponse
})

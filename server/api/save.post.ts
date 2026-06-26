import type { SaveCardRequest, SaveCardResponse, CardType } from '~/types'
import { enrichCard } from '../utils/glm'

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
  'pinterest.com': 'image',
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
  const db = getSupabaseAdmin()

  const userId = 'demo-user' // Replace with auth user id once auth is wired

  const type = detectType(body.url, body.type)

  // Optimistic insert — return fast, enrich in background
  const { data, error } = await db
    .from('cards')
    .insert({
      user_id: userId,
      type,
      url: body.url ?? null,
      title: body.title ?? null,
      content: body.text ?? null,
      image_url: body.image_url ?? null,
      tags: [],
      metadata: { source: body.source ?? 'web' },
    })
    .select('id')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 500, message: error?.message ?? 'Insert failed' })
  }

  const cardId = data.id

  // Background enrichment — don't await
  enrichCard({ url: body.url, title: body.title, text: body.text, type })
    .then(async (enriched) => {
      await db
        .from('cards')
        .update({
          title: enriched.title,
          content: enriched.summary || body.text,
          tags: enriched.tags,
          updated_at: new Date().toISOString(),
        })
        .eq('id', cardId)
    })
    .catch(() => {})

  return { id: cardId, status: 'enriching' } satisfies SaveCardResponse
})

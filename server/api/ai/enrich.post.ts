import { enrichCard } from '../../utils/glm'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    card_id: string
    url?: string
    title?: string
    text?: string
    type: string
  }>(event)

  const enriched = await enrichCard(body)
  const db = getSupabaseAdmin()

  const { error } = await db
    .from('cards')
    .update({
      title: enriched.title,
      content: enriched.summary,
      tags: enriched.tags,
      updated_at: new Date().toISOString(),
    })
    .eq('id', body.card_id)

  if (error) throw createError({ statusCode: 500, message: error.message })

  return enriched
})

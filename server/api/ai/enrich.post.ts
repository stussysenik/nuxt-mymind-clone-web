import { enrichCard } from '../../utils/nim'
import { getCardRepo } from '../../utils/cardRepo'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    card_id: string
    url?: string
    title?: string
    text?: string
    type: string
  }>(event)

  const enriched = await enrichCard(body)
  await getCardRepo().update(body.card_id, {
    title: enriched.title,
    content: enriched.summary,
    tags: enriched.tags
  })

  return enriched
})

import { getCardRepo } from '../utils/cardRepo'

export default defineEventHandler(async (event) => {
  const { q } = getQuery(event)
  if (!q || typeof q !== 'string') return { cards: [], total: 0 }
  const cards = await getCardRepo().search(q)
  return { cards, total: cards.length }
})

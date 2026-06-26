import { getCardRepo, type CardView } from '../../utils/cardRepo'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const view: CardView = query.deleted ? 'deleted' : query.archived ? 'archived' : 'active'

  return getCardRepo().list({
    view,
    type: query.type ? String(query.type) : undefined,
    tag: query.tag ? String(query.tag) : undefined,
    limit: Number(query.limit ?? 50),
    offset: Number(query.offset ?? 0)
  })
})

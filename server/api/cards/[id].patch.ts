import { getCardRepo } from '../../utils/cardRepo'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const body = await readBody<{ title?: string; tags?: string[]; content?: string }>(event)
  await getCardRepo().update(id, body)
  return { success: true }
})

import { getCardRepo } from '../../../utils/cardRepo'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  await getCardRepo().archive(id)
  return { success: true }
})

import type { Card } from '~/types'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const db = getSupabaseAdmin()
  const userId = 'demo-user'

  let q = db
    .from('cards')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .is('archived_at', null)
    .order('created_at', { ascending: false })

  if (query.type) q = q.eq('type', query.type as string)
  if (query.tag) q = q.contains('tags', [query.tag as string])

  const limit = Number(query.limit ?? 50)
  const offset = Number(query.offset ?? 0)
  q = q.range(offset, offset + limit - 1)

  const { data, error, count } = await q

  if (error) throw createError({ statusCode: 500, message: error.message })

  return { cards: (data ?? []) as Card[], total: count ?? 0 }
})

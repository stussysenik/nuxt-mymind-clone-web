import type { Card } from '~/types'

export default defineEventHandler(async (event) => {
  const { q } = getQuery(event)
  if (!q || typeof q !== 'string') return { cards: [], total: 0 }

  const db = getSupabaseAdmin()

  const { data, error } = await db
    .from('cards')
    .select('*')
    .eq('user_id', 'demo-user')
    .is('deleted_at', null)
    .or(`title.ilike.%${q}%,content.ilike.%${q}%`)
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) throw createError({ statusCode: 500, message: error.message })

  return { cards: (data ?? []) as Card[], total: data?.length ?? 0 }
})

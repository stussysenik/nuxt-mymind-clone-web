export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const db = getSupabaseAdmin()

  const { error } = await db
    .from('cards')
    .update({ deleted_at: null, archived_at: null })
    .eq('id', id)
    .eq('user_id', 'demo-user')

  if (error) throw createError({ statusCode: 500, message: error.message })
  return { success: true }
})

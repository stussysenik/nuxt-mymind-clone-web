export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody<{ title?: string; tags?: string[]; content?: string }>(event)
  const db = getSupabaseAdmin()

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.title !== undefined) patch.title = body.title
  if (body.tags !== undefined) patch.tags = body.tags
  if (body.content !== undefined) patch.content = body.content

  const { error } = await db
    .from('cards')
    .update(patch)
    .eq('id', id)
    .eq('user_id', 'demo-user')

  if (error) throw createError({ statusCode: 500, message: error.message })
  return { success: true }
})

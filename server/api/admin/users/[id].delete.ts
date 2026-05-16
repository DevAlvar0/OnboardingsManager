import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const requester = await serverSupabaseUser(event)
  if (!requester) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  if (requester.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 403, statusMessage: 'Sin permisos de gestor' })
  }

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID de usuario requerido' })

  const supabase = serverSupabaseServiceRole(event)

  await supabase.from('users').delete().eq('id', id)

  const { error } = await supabase.auth.admin.deleteUser(id)
  if (error) throw createError({ statusCode: 400, statusMessage: error.message })

  return { success: true }
})

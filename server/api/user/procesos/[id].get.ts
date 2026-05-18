import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const id = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  const { data: proceso, error } = await supabase
    .from('procesos')
    .select('id, titulo, descripcion, status, created_at, completed_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !proceso) throw createError({ statusCode: 404, statusMessage: 'Proceso no encontrado' })

  const { data: tareas } = await supabase
    .from('tareas')
    .select('id, descripcion, tipo, status, completed_at')
    .eq('proceso_id', id)

  return { ...proceso, tareas: tareas ?? [] }
})

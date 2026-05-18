import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const tareaId = getRouterParam(event, 'id')
  const { status } = await readBody(event)
  const supabase = serverSupabaseServiceRole(event)

  const { data: tarea } = await supabase
    .from('tareas')
    .select('id, proceso_id')
    .eq('id', tareaId)
    .single()

  if (!tarea) throw createError({ statusCode: 404, statusMessage: 'Tarea no encontrada' })

  const { data: proceso } = await supabase
    .from('procesos')
    .select('user_id')
    .eq('id', tarea.proceso_id)
    .eq('user_id', user.id)
    .single()

  if (!proceso) throw createError({ statusCode: 403, statusMessage: 'Sin permisos' })

  const { error } = await supabase
    .from('tareas')
    .update({
      status,
      completed_at: status === 'completado' ? new Date().toISOString() : null,
    })
    .eq('id', tareaId)

  if (error) throw createError({ statusCode: 500, statusMessage: error.message })

  return { success: true }
})

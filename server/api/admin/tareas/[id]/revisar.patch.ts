import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const tareaId = getRouterParam(event, 'id')
  const { accion } = await readBody(event)

  if (!['aprobar', 'rechazar'].includes(accion)) {
    throw createError({ statusCode: 400, statusMessage: 'Acción no válida' })
  }

  const supabase = serverSupabaseServiceRole(event)

  const { data: tarea } = await supabase
    .from('tareas')
    .select('proceso_id')
    .eq('id', tareaId)
    .single()

  if (!tarea) throw createError({ statusCode: 404 })

  const nuevoStatus = accion === 'aprobar' ? 'aprobado' : 'rechazado'

  const { error } = await supabase
    .from('tareas')
    .update({ status: nuevoStatus })
    .eq('id', tareaId)
    .eq('status', 'pendiente_revision')

  if (error) throw createError({ statusCode: 500, statusMessage: error.message })

  if (nuevoStatus === 'aprobado') {
    await completarProcesoSiListo(supabase, tarea.proceso_id)
  }

  return { success: true, status: nuevoStatus }
})

async function completarProcesoSiListo(supabase: any, procesoId: string) {
  const { data: tareas } = await supabase
    .from('tareas')
    .select('status')
    .eq('proceso_id', procesoId)

  if (tareas?.every((t: any) => t.status === 'aprobado')) {
    await supabase
      .from('procesos')
      .update({ status: 'completado', completed_at: new Date().toISOString() })
      .eq('id', procesoId)
  }
}

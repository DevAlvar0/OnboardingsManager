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

  // El filtro .eq('status', 'pendiente_revision') evita aprobar/rechazar dos veces la misma tarea
  const { error } = await supabase
    .from('tareas')
    .update({ status: nuevoStatus })
    .eq('id', tareaId)
    .eq('status', 'pendiente_revision')

  if (error) throw createError({ statusCode: 500, statusMessage: error.message })

  // Solo al aprobar tiene sentido comprobar si el proceso está terminado
  // Si se rechaza, el proceso nunca puede completarse hasta que el usuario reenvíe
  if (nuevoStatus === 'aprobado') {
    await completarProcesoSiListo(supabase, tarea.proceso_id)
  }

  return { success: true, status: nuevoStatus }
})

// Marca el proceso como completado solo si todas sus tareas están aprobadas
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

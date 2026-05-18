import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const tareaId = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  // Solo aceptamos esta ruta para tareas de tipo subida_dni
  const { data: tarea } = await supabase
    .from('tareas')
    .select('id, proceso_id, tipo')
    .eq('id', tareaId)
    .single()

  if (!tarea || tarea.tipo !== 'subida_dni') throw createError({ statusCode: 404 })

  // Verificamos que el proceso pertenece al usuario que hace la petición
  const { data: proceso } = await supabase
    .from('procesos')
    .select('user_id')
    .eq('id', tarea.proceso_id)
    .eq('user_id', user.id)
    .single()

  if (!proceso) throw createError({ statusCode: 403 })

  const parts = await readMultipartFormData(event)
  if (!parts?.length) throw createError({ statusCode: 400, statusMessage: 'No hay archivos' })

  const update: Record<string, string> = {}

  for (const part of parts) {
    if (!part.data || !part.name) continue

    // Conservamos la extensión original del archivo para no perder el formato
    const ext = (part.filename ?? '').split('.').pop() || 'jpg'
    const path = `${user.id}/${tareaId}/${part.name}.${ext}`

    // upsert: si el usuario fue rechazado puede subir nuevas imágenes sin conflicto
    const { error } = await supabase.storage.from('onboarding-docs').upload(path, part.data, {
      contentType: part.type ?? 'image/jpeg',
      upsert: true,
    })
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })

    if (part.name === 'anverso') update.archivo_dni_anverso = path
    if (part.name === 'reverso') update.archivo_dni_reverso = path
  }

  // Validamos que llegaron los dos lados antes de marcar la tarea
  if (!update.archivo_dni_anverso || !update.archivo_dni_reverso) {
    throw createError({ statusCode: 400, statusMessage: 'Faltan archivos (anverso y reverso)' })
  }

  await supabase.from('tareas').update({
    ...update,
    status: 'pendiente_revision',
    completed_at: new Date().toISOString(),
  }).eq('id', tareaId)

  return { success: true }
})

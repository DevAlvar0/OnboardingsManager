import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const tareaId = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  const { data: tarea } = await supabase
    .from('tareas')
    .select('id, proceso_id, tipo, status')
    .eq('id', tareaId)
    .single()

  if (!tarea) throw createError({ statusCode: 404 })

  // Verificamos que la tarea pertenece a un proceso del usuario autenticado
  const { data: proceso } = await supabase
    .from('procesos')
    .select('user_id')
    .eq('id', tarea.proceso_id)
    .eq('user_id', user.id)
    .single()

  if (!proceso) throw createError({ statusCode: 403 })

  const body = await readBody(event)
  const now = new Date().toISOString()

  if (tarea.tipo === 'datos_personales') {
    const { name, surname, dni, fecha_nacimiento, domicilio, puesto } = body
    // Los datos van directamente a la tabla users, no solo a la tarea
    const { error } = await supabase.from('users').update({
      name: name || null,
      surname: surname || null,
      dni: dni || null,
      fecha_nacimiento: fecha_nacimiento || null,
      domicilio: domicilio || null,
      puesto: puesto || null,
    }).eq('id', user.id)
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })
    await supabase.from('tareas').update({ status: 'pendiente_revision', completed_at: now }).eq('id', tareaId)

  } else if (tarea.tipo === 'politicas') {
    // Las políticas no requieren revisión del gestor — se auto-aprueban al enviar
    await supabase.from('tareas').update({ status: 'aprobado', completed_at: now }).eq('id', tareaId)
    await completarProcesoSiListo(supabase, tarea.proceso_id)

  } else if (tarea.tipo === 'firma_contrato') {
    const { firma_base64 } = body
    if (!firma_base64) throw createError({ statusCode: 400, statusMessage: 'Firma requerida' })

    // El canvas devuelve un data URL — quitamos el prefijo para quedarnos solo con los bytes
    const base64Data = (firma_base64 as string).replace(/^data:image\/png;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')

    const path = `${user.id}/${tareaId}/firma.png`
    const { error } = await supabase.storage.from('onboarding-docs').upload(path, buffer, {
      contentType: 'image/png',
      upsert: true, // upsert porque el usuario puede rechazarse y volver a firmar
    })
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })

    await supabase.from('tareas').update({
      status: 'pendiente_revision',
      completed_at: now,
      archivo_firma: path,
    }).eq('id', tareaId)

  } else {
    throw createError({ statusCode: 400, statusMessage: 'Tipo de tarea no válido para este endpoint' })
  }

  return { success: true }
})

// Igual que en revisar.patch.ts — se extrae como función para reusar la lógica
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

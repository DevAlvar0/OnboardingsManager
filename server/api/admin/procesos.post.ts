import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const { titulo, descripcion, user_id } = await readBody(event)

  if (!titulo?.trim()) throw createError({ statusCode: 400, statusMessage: 'El título es obligatorio' })
  if (!user_id) throw createError({ statusCode: 400, statusMessage: 'El usuario es obligatorio' })

  const supabase = serverSupabaseServiceRole(event)

  const { data: proceso, error: procesoError } = await supabase
    .from('procesos')
    .insert({ titulo: titulo.trim(), descripcion: descripcion?.trim() || null, status: 'pendiente', user_id })
    .select()
    .single()

  if (procesoError) throw createError({ statusCode: 500, statusMessage: procesoError.message })

  const tareas = [
    { proceso_id: proceso.id, tipo: 'datos_personales', descripcion: 'datos_personales', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'subida_dni', descripcion: 'subida_dni', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'politicas', descripcion: 'politicas', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'firma_contrato', descripcion: 'firma_contrato', status: 'pendiente' },
  ]

  const { error: tareasError } = await supabase.from('tareas').insert(tareas)
  if (tareasError) {
    await supabase.from('procesos').delete().eq('id', proceso.id)
    throw createError({ statusCode: 500, statusMessage: tareasError.message })
  }

  return proceso
})

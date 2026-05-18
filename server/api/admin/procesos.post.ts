import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  // FormData porque el body lleva el PDF del contrato junto con los campos de texto
  const parts = await readMultipartFormData(event)
  const get = (name: string) => parts?.find(p => p.name === name)?.data?.toString()

  const titulo = get('titulo')
  const descripcion = get('descripcion')
  const user_id = get('user_id')
  const filePart = parts?.find(p => p.name === 'contrato')

  if (!titulo?.trim()) throw createError({ statusCode: 400, statusMessage: 'El título es obligatorio' })
  if (!user_id) throw createError({ statusCode: 400, statusMessage: 'El usuario es obligatorio' })
  if (!filePart?.data?.length) throw createError({ statusCode: 400, statusMessage: 'El contrato es obligatorio' })

  // Service role para saltarse las políticas RLS en escritura
  const supabase = serverSupabaseServiceRole(event)

  const { data: proceso, error: procesoError } = await supabase
    .from('procesos')
    .insert({ titulo: titulo.trim(), descripcion: descripcion?.trim() || null, status: 'pendiente', user_id })
    .select()
    .single()

  if (procesoError) throw createError({ statusCode: 500, statusMessage: procesoError.message })

  // Las 4 tareas se crean automáticamente en el orden del onboarding
  const tareas = [
    { proceso_id: proceso.id, tipo: 'datos_personales', descripcion: 'datos_personales', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'subida_dni', descripcion: 'subida_dni', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'politicas', descripcion: 'politicas', status: 'pendiente' },
    { proceso_id: proceso.id, tipo: 'firma_contrato', descripcion: 'firma_contrato', status: 'pendiente' },
  ]

  const { error: tareasError } = await supabase.from('tareas').insert(tareas)
  if (tareasError) {
    // Rollback: si las tareas no se crean, no tiene sentido dejar el proceso huérfano
    await supabase.from('procesos').delete().eq('id', proceso.id)
    throw createError({ statusCode: 500, statusMessage: tareasError.message })
  }

  const contratoPath = `${user_id}/contratos/${proceso.id}.pdf`
  const { error: storageError } = await supabase
    .storage
    .from('onboarding-docs')
    .upload(contratoPath, filePart.data, { contentType: 'application/pdf', upsert: false })

  if (storageError) {
    // Rollback: el proceso sin contrato no es funcional — la cascada elimina las tareas
    await supabase.from('procesos').delete().eq('id', proceso.id)
    throw createError({ statusCode: 500, statusMessage: storageError.message })
  }

  await supabase.from('procesos').update({ contrato_path: contratoPath }).eq('id', proceso.id)

  return { ...proceso, contrato_path: contratoPath }
})

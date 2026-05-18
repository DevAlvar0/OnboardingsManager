import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const tareaId = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  const { data: tarea } = await supabase
    .from('tareas')
    .select('id, proceso_id, descripcion, tipo, status, completed_at, archivo_dni_anverso, archivo_dni_reverso, archivo_firma')
    .eq('id', tareaId)
    .single()

  if (!tarea) throw createError({ statusCode: 404, statusMessage: 'Tarea no encontrada' })

  const { data: proceso } = await supabase
    .from('procesos')
    .select('user_id, titulo, contrato_path')
    .eq('id', tarea.proceso_id)
    .eq('user_id', user.id)
    .single()

  if (!proceso) throw createError({ statusCode: 403, statusMessage: 'Sin permisos' })

  const makeUrl = async (path: string | null) => {
    if (!path) return null
    const { data } = await supabase.storage.from('onboarding-docs').createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  const [contrato_url, url_dni_anverso, url_dni_reverso, url_firma] = await Promise.all([
    tarea.tipo === 'firma_contrato' ? makeUrl(proceso.contrato_path) : Promise.resolve(null),
    makeUrl(tarea.archivo_dni_anverso),
    makeUrl(tarea.archivo_dni_reverso),
    makeUrl(tarea.archivo_firma),
  ])

  return { ...tarea, proceso_titulo: proceso.titulo, contrato_url, url_dni_anverso, url_dni_reverso, url_firma }
})

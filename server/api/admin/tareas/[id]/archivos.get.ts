import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const tareaId = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  const { data: tarea } = await supabase
    .from('tareas')
    .select('id, tipo, archivo_dni_anverso, archivo_dni_reverso, archivo_firma, proceso_id')
    .eq('id', tareaId)
    .single()

  if (!tarea) throw createError({ statusCode: 404 })

  const makeUrl = async (path: string | null) => {
    if (!path) return null
    const { data } = await supabase.storage.from('onboarding-docs').createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  const [url_anverso, url_reverso, url_firma] = await Promise.all([
    makeUrl(tarea.archivo_dni_anverso),
    makeUrl(tarea.archivo_dni_reverso),
    makeUrl(tarea.archivo_firma),
  ])

  return { url_anverso, url_reverso, url_firma }
})

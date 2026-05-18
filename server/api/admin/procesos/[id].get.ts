import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const id = getRouterParam(event, 'id')
  const supabase = serverSupabaseServiceRole(event)

  const { data: proceso, error } = await supabase
    .from('procesos')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !proceso) throw createError({ statusCode: 404, statusMessage: 'Proceso no encontrado' })

  const [{ data: usuario }, { data: tareas }] = await Promise.all([
    supabase.from('users').select('id, name, surname, email, dni, fecha_nacimiento, domicilio, puesto, rol').eq('id', proceso.user_id).single(),
    supabase.from('tareas').select('*').eq('proceso_id', id),
  ])

  const makeUrl = async (path: string | null) => {
    if (!path) return null
    const { data } = await supabase.storage.from('onboarding-docs').createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  const tareasConUrls = await Promise.all(
    (tareas ?? []).map(async tarea => {
      const [url_anverso, url_reverso, url_firma] = await Promise.all([
        makeUrl(tarea.archivo_dni_anverso),
        makeUrl(tarea.archivo_dni_reverso),
        makeUrl(tarea.archivo_firma),
      ])
      return { ...tarea, url_anverso, url_reverso, url_firma }
    })
  )

  const ORDEN: Record<string, number> = { datos_personales: 1, subida_dni: 2, politicas: 3, firma_contrato: 4 }
  tareasConUrls.sort((a, b) => (ORDEN[a.tipo ?? ''] ?? 99) - (ORDEN[b.tipo ?? ''] ?? 99))

  return { ...proceso, usuario, tareas: tareasConUrls }
})

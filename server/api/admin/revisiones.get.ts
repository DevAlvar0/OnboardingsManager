import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const supabase = serverSupabaseServiceRole(event)

  // Solo las tareas que el usuario ya envió y esperan validación del gestor
  const { data: tareas, error } = await supabase
    .from('tareas')
    .select('id, tipo, status, proceso_id, completed_at, archivo_dni_anverso, archivo_dni_reverso, archivo_firma')
    .eq('status', 'pendiente_revision')
    .order('completed_at') // las más antiguas primero — FIFO

  if (error) throw createError({ statusCode: 500, statusMessage: error.message })
  if (!tareas?.length) return []

  // Supabase no permite joins directos entre tablas con RLS cuando usamos service role en modo
  // sin contexto de usuario, así que hacemos las relaciones a mano con Maps para evitar N+1
  const procesoIds = [...new Set(tareas.map(t => t.proceso_id))]
  const { data: procesos } = await supabase
    .from('procesos')
    .select('id, titulo, user_id')
    .in('id', procesoIds)

  const userIds = [...new Set((procesos ?? []).map(p => p.user_id))]
  const { data: usuarios } = await supabase
    .from('users')
    .select('id, name, surname, email, dni, fecha_nacimiento, domicilio, puesto')
    .in('id', userIds)

  const procesoMap = Object.fromEntries((procesos ?? []).map(p => [p.id, p]))
  const userMap = Object.fromEntries((usuarios ?? []).map(u => [u.id, u]))

  // Montamos cada revisión con su proceso y usuario ya resueltos
  return tareas.map(tarea => {
    const proceso = procesoMap[tarea.proceso_id]
    const usuario = proceso ? userMap[proceso.user_id] : null
    return { ...tarea, proceso_titulo: proceso?.titulo ?? null, usuario }
  })
})

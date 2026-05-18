import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })

  const supabase = serverSupabaseServiceRole(event)

  const { data, error } = await supabase
    .from('procesos')
    .select('id, titulo, descripcion, status, created_at, completed_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw createError({ statusCode: 500, statusMessage: error.message });

  return data ?? []
})

import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado o sin permisos' })
  }

  const supabase = serverSupabaseServiceRole(event)

  const { data, error } = await supabase
    .from('procesos')
    .select('*')

  if (error) throw createError({ statusCode: 400, statusMessage: error.message })

  return data
})

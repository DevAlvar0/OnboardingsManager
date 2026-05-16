// server/api/me.ts
import { serverSupabaseUser, serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event)
  
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  }

  const supabase = await serverSupabaseClient(event)

  const { data, error } = await supabase
    .from('users')
    .select('rol')
    .eq('id', user.id)
    .single()

  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: 'Perfil no encontrado' })
  }

  return data
})
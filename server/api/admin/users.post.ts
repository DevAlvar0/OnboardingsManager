import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id) throw createError({ statusCode: 401, statusMessage: 'No autenticado' })
  if (user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 403, statusMessage: 'Sin permisos de gestor' })
  }

  const body = await readBody(event)
  const { email, password, name, surname, dni, puesto, rol = 'usuario' } = body

  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'Email y contraseña son obligatorios' })
  }

  const supabase = serverSupabaseServiceRole(event)

  const { data, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    user_metadata: { rol, name: name || null, surname: surname || null },
    email_confirm: true,
  })

  if (authError) throw createError({ statusCode: 400, statusMessage: authError.message })

  const { error: dbError } = await supabase
    .from('users')
    .insert({
      id: data.user.id,
      email,
      name: name || null,
      surname: surname || null,
      dni: dni || null,
      puesto: puesto || null,
      rol,
    })

  if (dbError) {
    await supabase.auth.admin.deleteUser(data.user.id)
    throw createError({ statusCode: 400, statusMessage: dbError.message })
  }

  return { success: true }
})

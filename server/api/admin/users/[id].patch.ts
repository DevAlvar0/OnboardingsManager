import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient(event)
  const { data: { user } } = await client.auth.getUser()
  if (!user?.id || user.user_metadata?.rol !== 'gestor') {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID requerido' })

  const { name, surname, dni, puesto, rol, fecha_nacimiento, domicilio } = await readBody(event)

  const supabase = serverSupabaseServiceRole(event)

  // Actualizamos los datos en la tabla pública
  const { error: dbError } = await supabase
    .from('users')
    .update({
      name: name || null,
      surname: surname || null,
      dni: dni || null,
      puesto: puesto || null,
      rol,
      fecha_nacimiento: fecha_nacimiento || null,
      domicilio: domicilio || null,
    })
    .eq('id', id)

  if (dbError) throw createError({ statusCode: 500, statusMessage: dbError.message })

  // También actualizamos user_metadata en auth para que el middleware de rol funcione correctamente
  const { error: authError } = await supabase.auth.admin.updateUserById(id, {
    user_metadata: { rol, name: name || null, surname: surname || null },
  })

  if (authError) throw createError({ statusCode: 500, statusMessage: authError.message })

  return { success: true }
})

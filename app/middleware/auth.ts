export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient()

  // getUser() valida el JWT contra Supabase — más seguro que getSession() que solo lee la cookie
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return navigateTo('/login')
  }

  const rol = user.user_metadata?.rol

  // La raíz redirige a cada panel según rol; no tiene contenido propio
  if (to.path === '/') {
    if (rol === 'gestor') return navigateTo('/gestor')
    if (rol === 'usuario') return navigateTo('/user')
    return navigateTo('/login')
  }

  // Cruce de roles: un usuario que intenta entrar a /gestor va a /user y viceversa
  if (to.path.startsWith('/gestor') && rol !== 'gestor') return navigateTo('/user')
  if (to.path.startsWith('/user') && rol !== 'usuario') return navigateTo('/gestor')
})

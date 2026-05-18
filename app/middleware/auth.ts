export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return navigateTo('/login')
  }

  const rol = user.user_metadata?.rol

  // Ruta raíz
  if (to.path === '/') {
    if (rol === 'gestor') {
      return navigateTo('/gestor')
    }

    if (rol === 'usuario') {
      return navigateTo('/user')
    }

    return navigateTo('/login')
  }

  // Protección rutas gestor
  if (to.path.startsWith('/gestor') && rol !== 'gestor') {
    return navigateTo('/user')
  }

  // Protección rutas user
  if (to.path.startsWith('/user') && rol !== 'usuario') {
    return navigateTo('/gestor')
  }
})
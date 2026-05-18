export default defineNuxtRouteMiddleware(async () => {
  const supabase = useSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()

  // Si no hay sesión, dejamos pasar — el usuario puede ver el login
  if (!user) return

  // Si ya tiene sesión activa, no tiene sentido que vea el login
  const rol = user.user_metadata?.rol
  if (rol === 'gestor') return navigateTo('/gestor')
  if (rol === 'usuario') return navigateTo('/user')
})

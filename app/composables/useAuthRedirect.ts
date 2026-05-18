export const useAuthRedirect = () => {
  const supabase = useSupabaseClient()

  const redirectByRole = async () => {
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return navigateTo('/login')
    }

    const rol = session.user.user_metadata?.rol

    if (rol === 'gestor') return navigateTo('/gestor')
    if (rol === 'usuario') return navigateTo('/user')

    console.error('El usuario no tiene un rol válido')
    return navigateTo('/login')
  }

  return { redirectByRole }
}

export const useAuthRedirect = () => {
  const supabase = useSupabaseClient()

  const redirectByRole = async () => {
    // Aquí usamos getSession en lugar de getUser porque acabamos de hacer signIn
    // y la sesión ya está en la cookie local — no hace falta revalidar con el servidor
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) return navigateTo('/login')

    const rol = session.user.user_metadata?.rol
    if (rol === 'gestor') return navigateTo('/gestor')
    if (rol === 'usuario') return navigateTo('/user')

    console.error('El usuario no tiene un rol válido')
    return navigateTo('/login')
  }

  return { redirectByRole }
}

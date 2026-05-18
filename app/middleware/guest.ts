export default defineNuxtRouteMiddleware(async () => {
    const supabase = useSupabaseClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return

    const rol = user.user_metadata?.rol

    if (rol === 'gestor') return navigateTo('/gestor')
    if (rol === 'usuario') return navigateTo('/user')
})
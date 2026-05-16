// middleware/auth.ts
export default defineNuxtRouteMiddleware((to) => {
    const user = useSupabaseUser()
  
    if (!user.value) {
      return navigateTo('/login')
    }
  
    // Leemos el rol del token
    const rol = user.value.user_metadata?.rol
  
    if (to.path === '/user' || to.path.startsWith('/user/')) {
      if (rol === 'gestor') return navigateTo('/gestor')
      return
    } 
    
    else if (to.path === '/gestor' || to.path.startsWith('/gestor/')) {
      if (rol === 'usuario') return navigateTo('/user')
      return
    }
  })
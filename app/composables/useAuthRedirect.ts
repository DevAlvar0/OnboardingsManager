// composables/useAuthRedirect.ts

export const useAuthRedirect = () => {
    const user = useSupabaseUser() // Obtenemos el usuario reactivo de Nuxt
  
    const redirectByRole = async () => {
      try {
        // 1. Verificamos que hay un usuario logueado
        if (!user.value) {
          return navigateTo('/login')
        }
  
        // 2. Extraemos el rol directamente de su Metadata
        // No hay llamadas a la API, esto es lectura en memoria (0 milisegundos)
        const userRol = user.value.user_metadata?.rol
  
        // 3. Redirección
        if (userRol === 'gestor') {
          return navigateTo('/gestor')
        } else if (userRol === 'usuario') {
          return navigateTo('/user')
        } else {
          // Por si acaso un usuario no tiene rol asignado
          console.error('El usuario no tiene un rol válido')
          return navigateTo('/')
        }
  
      } catch (error) {
        console.error('Error en redirectByRole:', error)
      }
    }
  
    return { redirectByRole }
  }
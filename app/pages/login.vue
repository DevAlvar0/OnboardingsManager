<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
    <div class="absolute top-4 right-4">
      <UColorModeButton size="sm" variant="ghost" color="neutral" />
    </div>

    <div class="w-full max-w-sm space-y-8">
      <div class="flex justify-center">
        <AppLogo class="h-8 w-auto text-gray-900 dark:text-white" />
      </div>

      <UAuthForm
        icon="i-lucide-lock-keyhole"
        title="Bienvenido"
        description="Inicia sesión para acceder a tu panel"
        :fields="loginFields"
        :submit="{ label: 'Iniciar sesión', block: true, size: 'lg', loadingAuto: true }"
        :loading="loading"
        @submit="handleLogin"
      />

      <UAlert
        v-if="errorMsg"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        description="Email o contraseña incorrectos"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'guest' })

const loading = ref(false)
const errorMsg = ref('')

const { redirectByRole } = useAuthRedirect()
const supabase = useSupabaseClient()

const loginFields = [
  {
    name: 'email',
    type: 'email',
    label: 'Correo electrónico',
    placeholder: 'tu@correo.com',
    required: true,
  },
  {
    name: 'password',
    type: 'password',
    label: 'Contraseña',
    placeholder: '••••••••',
    required: true,
  },
]

async function handleLogin({ data }: { data: { email: string; password: string } }) {
  if (loading.value) return
  loading.value = true
  errorMsg.value = ''

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })
    if (error) throw error
    await redirectByRole()
  } catch (err: any) {
    errorMsg.value = err?.message ?? 'Error al iniciar sesión'
  } finally {
    loading.value = false
  }
}
</script>

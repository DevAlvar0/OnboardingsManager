<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
    <div class="w-full max-w-sm space-y-8 text-center">
      <div class="flex justify-center">
        <AppLogo class="h-8 w-auto text-gray-900 dark:text-white" />
      </div>

      <UCard class="text-center">
        <div class="flex flex-col items-center gap-4 py-4">
          <div class="size-12 rounded-full bg-primary-50 dark:bg-primary-950 flex items-center justify-center">
            <UIcon name="i-lucide-mail-check" class="size-6 text-primary-500" />
          </div>
          <div class="space-y-1">
            <p class="font-semibold text-gray-900 dark:text-white">Verificando sesión</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">
              Espera un momento mientras confirmamos tu acceso…
            </p>
          </div>
          <USkeleton class="h-1.5 w-48 rounded-full" />
        </div>
      </UCard>

      <p class="text-xs text-gray-400">
        ¿Problemas para acceder?
        <UButton variant="link" size="xs" to="/login" label="Volver al login" class="p-0" />
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const user = useSupabaseUser()

watch(user, () => {
  if (user.value) navigateTo('/')
}, { immediate: true })
</script>

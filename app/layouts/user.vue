<template>
  <UDashboardGroup>
    <UDashboardPanel>
      <template #header>
        <header class="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-800 bg-background shrink-0">
          <h1 class="text-lg font-semibold text-gray-900 dark:text-white">Mi portal</h1>
          <div class="flex items-center gap-2">
            <UUser
              :name="authUser?.email"
              :avatar="{ alt: fullName || authUser?.email || '', size: 'sm' }"
              size="sm"
              class="hidden sm:flex"
            />
            <USeparator orientation="vertical" class="h-5 mx-1 hidden sm:block" />
            <UBadge label="Usuario" size="sm" variant="subtle" color="neutral" />
            <UColorModeButton size="sm" variant="ghost" color="neutral" />
            <UTooltip text="Cerrar sesión" :content="{ side: 'bottom' }">
              <UButton icon="i-lucide-log-out" size="sm" variant="ghost" color="neutral" aria-label="Cerrar sesión" @click="logout" />
            </UTooltip>
          </div>
        </header>
      </template>
      <template #body>
        <div class="flex flex-col min-h-full">
          <div class="flex-1">
            <slot />
          </div>
          <AppFooter />
        </div>
      </template>
    </UDashboardPanel>
  </UDashboardGroup>
</template>

<script setup lang="ts">
const supabase = useSupabaseClient()
const authUser = useSupabaseUser()

const fullName = ref<string | null>(null)

async function fetchName() {
  if (!authUser.value?.id) return
  const { data } = await supabase
    .from('users')
    .select('name, surname')
    .eq('id', authUser.value.id)
    .single()
  if (data) {
    fullName.value = [data.name, data.surname].filter(Boolean).join(' ') || null
  }
}

async function logout() {
  await supabase.auth.signOut()
  await navigateTo('/login')
}

onMounted(fetchName)
</script>

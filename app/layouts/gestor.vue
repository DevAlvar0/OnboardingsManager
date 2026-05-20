<template>
  <UDashboardGroup>
    <UDashboardSidebar class="w-56!">
      <template #header>
        <div class="flex items-center gap-3 px-3 py-1">
          <UIcon name="i-lucide-building-2" class="size-6 text-primary shrink-0" />
          <span class="font-bold text-base">Onboarding</span>
        </div>
      </template>

      <nav class="flex flex-col gap-1 px-3 pt-2">
        <button
          v-for="item in flatNavItems"
          :key="item.view"
          class="flex flex-col items-center gap-2 py-5 rounded-xl transition-colors w-full"
          :class="view === item.view
            ? 'bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400'
            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'"
          @click="switchView(item.view)"
        >
          <UIcon :name="item.icon" class="size-6" />
          <span class="text-sm font-medium">{{ item.label }}</span>
        </button>
      </nav>
    </UDashboardSidebar>

    <UDashboardPanel>
      <template #header>
        <header class="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-800 bg-background shrink-0">
          <div class="flex items-center gap-3">
            <UDashboardSidebarToggle class="lg:hidden" />
            <h1 class="text-lg font-semibold text-gray-900 dark:text-white">{{ currentTitle }}</h1>
          </div>
          <div class="flex items-center gap-2">
            <UUser
              :name="authUser?.email"
              :avatar="{ alt: fullName || authUser?.email || '', size: 'sm' }"
              size="sm"
              class="hidden sm:flex"
            />
            <USeparator orientation="vertical" class="h-5 mx-1 hidden sm:block" />
            <UBadge label="Gestor" size="sm" variant="subtle" color="primary" />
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
const route = useRoute()
const { view } = useGestorView()

const fullName = ref<string | null>(null)

const flatNavItems = [
  { label: 'Procesos', icon: 'i-lucide-clipboard-list', view: 'procesos' as const },
  { label: 'Usuarios', icon: 'i-lucide-users', view: 'usuarios' as const },
  { label: 'Revisiones', icon: 'i-lucide-clipboard-check', view: 'revisiones' as const },
]

const currentTitle = computed(() => {
  if (route.path === '/gestor') {
    return flatNavItems.find(item => item.view === view.value)?.label ?? 'Panel de gestión'
  }
  if (route.path.startsWith('/gestor/procesos/')) return 'Detalle del proceso'
  return 'Panel de gestión'
})

async function switchView(v: typeof view.value) {
  view.value = v
  if (route.path !== '/gestor') {
    await navigateTo('/gestor')
  }
}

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

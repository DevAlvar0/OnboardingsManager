<template>
  <div class="flex h-screen overflow-hidden">
    <aside class="w-60 shrink-0 flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
      <div class="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
        <p class="font-semibold text-gray-900 dark:text-white">Panel Gestor</p>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{{ user?.email }}</p>
      </div>

      <nav class="flex-1 p-3 space-y-0.5">
        <button
          v-for="item in navItems"
          :key="item.key"
          class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="currentSection === item.key
            ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400'
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'"
          @click="currentSection = item.key"
        >
          <UIcon :name="item.icon" class="size-4 shrink-0" />
          {{ item.label }}
        </button>
      </nav>

      <div class="p-3 border-t border-gray-200 dark:border-gray-800">
        <button
          class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950 transition-colors"
          @click="logout"
        >
          <UIcon name="i-lucide-log-out" class="size-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>

    <main class="flex-1 overflow-auto bg-gray-50 dark:bg-gray-950">
      <GestorDashboard v-if="currentSection === 'dashboard'" />
      <GestorProcesos v-else-if="currentSection === 'procesos'" />
      <GestorUsuarios v-else-if="currentSection === 'usuarios'" />
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })

const supabase = useSupabaseClient()
const user = useSupabaseUser()

type Section = 'dashboard' | 'procesos' | 'usuarios'
const currentSection = ref<Section>('dashboard')

const navItems = [
  { key: 'dashboard' as Section, label: 'Dashboard', icon: 'i-lucide-layout-dashboard' },
  { key: 'procesos' as Section, label: 'Procesos', icon: 'i-lucide-clipboard-list' },
  { key: 'usuarios' as Section, label: 'Usuarios', icon: 'i-lucide-users' },
]

async function logout() {
  await supabase.auth.signOut()
  await navigateTo('/')
}
</script>

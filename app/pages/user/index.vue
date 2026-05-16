<template>
  <div class="flex h-screen overflow-hidden">
    <aside class="w-60 shrink-0 flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
      <div class="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
        <p class="font-semibold text-gray-900 dark:text-white">
          {{ nombreCompleto || 'Mi panel' }}
        </p>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{{ user?.email }}</p>
      </div>

      <nav class="flex-1 p-3">
        <div class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400">
          <UIcon name="i-lucide-clipboard-list" class="size-4 shrink-0" />
          Mis procesos
        </div>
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

    <main class="flex-1 overflow-auto bg-gray-50 dark:bg-gray-950 p-6">
      <div class="mb-6">
        <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Mis procesos</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Procesos asignados a tu cuenta</p>
      </div>

      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <p class="text-sm text-gray-500 dark:text-gray-400">Total</p>
          <p class="text-2xl font-bold text-gray-900 dark:text-white mt-1">{{ procesos.length }}</p>
        </div>
        <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <p class="text-sm text-gray-500 dark:text-gray-400">En progreso</p>
          <p class="text-2xl font-bold text-primary-600 mt-1">{{ enProgreso }}</p>
        </div>
        <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <p class="text-sm text-gray-500 dark:text-gray-400">Completados</p>
          <p class="text-2xl font-bold text-green-600 mt-1">{{ completados }}</p>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
        <UTable :data="procesos" :columns="columns" :loading="loading">
          <template #status-cell="{ row }">
            <UBadge :color="statusColor(row.original.status)" variant="subtle" size="sm">
              {{ statusLabel(row.original.status) }}
            </UBadge>
          </template>
          <template #empty>
            <div class="py-10 text-center text-sm text-gray-500">No tienes procesos asignados.</div>
          </template>
        </UTable>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })

interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  created_at: string
}

const supabase = useSupabaseClient()
const user = useSupabaseUser()
const loading = ref(false)
const procesos = ref<Proceso[]>([])

const nombreCompleto = computed(() => {
  const meta = user.value?.user_metadata
  if (!meta) return ''
  return [meta.name, meta.surname].filter(Boolean).join(' ')
})

const columns = [
  { accessorKey: 'titulo', header: 'Título' },
  { accessorKey: 'descripcion', header: 'Descripción' },
  { id: 'status', accessorKey: 'status', header: 'Estado' },
]

const enProgreso = computed(() => procesos.value.filter(p => p.status === 'en_progreso').length)
const completados = computed(() => procesos.value.filter(p => p.status === 'completado').length)

function statusColor(status: string) {
  const map: Record<string, string> = {
    pendiente: 'warning',
    en_progreso: 'info',
    completado: 'success',
    cancelado: 'error',
  }
  return map[status] ?? 'neutral'
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado',
    cancelado: 'Cancelado',
  }
  return map[status] ?? status
}

async function fetchProcesos() {
  if (!user.value) return
  loading.value = true
  const { data } = await supabase
    .from('procesos')
    .select('id, titulo, descripcion, status, created_at')
    .eq('user_id', user.value.id)
    .order('created_at', { ascending: false })
  procesos.value = (data as Proceso[]) ?? []
  loading.value = false
}

async function logout() {
  await supabase.auth.signOut()
  await navigateTo('/')
}

onMounted(fetchProcesos)
</script>

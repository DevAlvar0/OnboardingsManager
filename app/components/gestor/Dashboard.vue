<template>
  <div class="p-6">
    <div class="mb-6">
      <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Dashboard</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Vista general de procesos y usuarios asignados</p>
    </div>

    <div class="grid grid-cols-3 gap-4 mb-6">
      <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <p class="text-sm text-gray-500 dark:text-gray-400">Total procesos</p>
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
      <div class="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <h3 class="font-medium text-gray-900 dark:text-white">Procesos con usuarios asignados</h3>
      </div>
      <UTable :data="procesos" :columns="columns" :loading="loading">
        <template #status-cell="{ row }">
          <UBadge :color="statusColor(row.original.status)" variant="subtle" size="sm">
            {{ statusLabel(row.original.status) }}
          </UBadge>
        </template>
        <template #usuario-cell="{ row }">
          <div v-if="row.original.users" class="text-sm">
            <p class="font-medium text-gray-800 dark:text-gray-200">
              {{ [row.original.users.name, row.original.users.surname].filter(Boolean).join(' ') || '—' }}
            </p>
            <p class="text-gray-400 text-xs">{{ row.original.users.email }}</p>
          </div>
          <span v-else class="text-sm text-gray-400">—</span>
        </template>
        <template #empty>
          <div class="py-10 text-center text-sm text-gray-500">No hay procesos registrados</div>
        </template>
      </UTable>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  user_id: string
  created_at: string
  completed_at: string | null
  users: { name: string | null; surname: string | null; email: string } | null
}

const supabase = useSupabaseClient()
const loading = ref(false)
const procesos = ref<Proceso[]>([])

const columns = [
  { accessorKey: 'titulo', header: 'Proceso' },
  { accessorKey: 'descripcion', header: 'Descripción' },
  { id: 'status', accessorKey: 'status', header: 'Estado' },
  { id: 'usuario', header: 'Usuario asignado' },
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
  loading.value = true
  const { data } = await supabase
    .from('procesos')
    .select('*, users(name, surname, email)')
    .order('created_at', { ascending: false })
  procesos.value = (data as Proceso[]) ?? []
  loading.value = false
}

onMounted(fetchProcesos)
</script>

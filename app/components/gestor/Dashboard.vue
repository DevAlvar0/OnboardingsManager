<template>
  <div class="p-6 space-y-6 max-w-6xl mx-auto">
    <!-- Header -->
    <div>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Dashboard</h2>
      <p class="text-sm text-gray-400 mt-0.5">Vista general de procesos y usuarios asignados</p>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <UCard v-for="stat in stats" :key="stat.label">
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-xs text-gray-500 dark:text-gray-400 font-medium">{{ stat.label }}</p>
            <p class="text-2xl font-bold mt-1" :class="stat.color">{{ stat.value }}</p>
          </div>
          <div class="size-8 rounded-lg flex items-center justify-center shrink-0" :class="stat.bg">
            <UIcon :name="stat.icon" class="size-4" :class="stat.color" />
          </div>
        </div>
        <template v-if="procesos.length">
          <USeparator class="my-3" />
          <div class="flex items-center gap-2">
          </div>
        </template>
      </UCard>
    </div>

    <!-- Table -->
    <UCard>
      <template #header>
        <div class="flex items-center justify-between">
          <div>
            <p class="font-semibold text-gray-900 dark:text-white text-sm">Procesos con usuarios asignados</p>
            <p class="text-xs text-gray-400 mt-0.5">Todos los procesos del sistema</p>
          </div>
          <UBadge :label="`${procesos.length} procesos`" variant="subtle" color="neutral" size="sm" />
        </div>
      </template>

      <UTable :data="procesos" :columns="columns" :loading="loading">
        <template #status-cell="{ row }">
          <UBadge
            :color="statusColor(row.original.status)"
            variant="subtle"
            size="sm"
            :icon="statusIcon(row.original.status)"
          >
            {{ statusLabel(row.original.status) }}
          </UBadge>
        </template>

        <template #usuario-cell="{ row }">
          <div v-if="row.original.users">
            <UUser
              :name="[row.original.users.name, row.original.users.surname].filter(Boolean).join(' ') || row.original.users.email"
              :description="row.original.users.email"
              :avatar="{ alt: row.original.users.email, size: 'xs' }"
              size="xs"
            />
          </div>
          <span v-else class="text-sm text-gray-400">—</span>
        </template>

        <template #empty>
          <UEmpty
            icon="i-lucide-clipboard-list"
            title="Sin procesos"
            description="No hay procesos registrados en el sistema."
          />
        </template>
      </UTable>
    </UCard>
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

const stats = computed(() => [
  {
    label: 'Total procesos',
    value: procesos.value.length,
    raw: procesos.value.length,
    icon: 'i-lucide-clipboard-list',
    color: 'text-gray-700 dark:text-gray-300',
    bg: 'bg-gray-100 dark:bg-gray-800',
    progressColor: 'neutral' as const,
  },
  {
    label: 'Pendientes',
    value: procesos.value.filter(p => p.status === 'pendiente').length,
    raw: procesos.value.filter(p => p.status === 'pendiente').length,
    icon: 'i-lucide-clock',
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950',
    progressColor: 'warning' as const,
  },
  {
    label: 'En progreso',
    value: procesos.value.filter(p => p.status === 'en_progreso').length,
    raw: procesos.value.filter(p => p.status === 'en_progreso').length,
    icon: 'i-lucide-loader-circle',
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-950',
    progressColor: 'info' as const,
  },
  {
    label: 'Completados',
    value: procesos.value.filter(p => p.status === 'completado').length,
    raw: procesos.value.filter(p => p.status === 'completado').length,
    icon: 'i-lucide-circle-check',
    color: 'text-green-600',
    bg: 'bg-green-50 dark:bg-green-950',
    progressColor: 'success' as const,
  },
])

function statusColor(status: string) {
  const map: Record<string, string> = { pendiente: 'warning', en_progreso: 'info', completado: 'success', cancelado: 'error' }
  return map[status] ?? 'neutral'
}

function statusIcon(status: string) {
  const map: Record<string, string> = {
    pendiente: 'i-lucide-clock',
    en_progreso: 'i-lucide-loader-circle',
    completado: 'i-lucide-circle-check',
    cancelado: 'i-lucide-circle-x',
  }
  return map[status]
}

function statusLabel(status: string) {
  const map: Record<string, string> = { pendiente: 'Pendiente', en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado' }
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

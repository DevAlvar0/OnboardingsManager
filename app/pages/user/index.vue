<template>
  <div class="p-6 space-y-6 max-w-5xl mx-auto">
    <!-- Stats -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
      </UCard>
    </div>

    <!-- Process cards -->
    <div v-if="procesos.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <UCard
        v-for="proceso in procesos"
        :key="proceso.id"
        class="cursor-pointer transition-shadow hover:shadow-md"
        @click="navigateTo(`/user/procesos/${proceso.id}`)"
      >
        <div class="flex items-start justify-between gap-2 mb-2">
          <h3 class="font-semibold text-sm text-gray-900 dark:text-white leading-snug">{{ proceso.titulo }}</h3>
          <UBadge
            :color="statusColor(proceso.status)"
            variant="subtle"
            size="xs"
            :label="statusLabel(proceso.status)"
            class="shrink-0"
          />
        </div>
        <p v-if="proceso.descripcion" class="text-xs text-gray-400 line-clamp-2 mb-4">{{ proceso.descripcion }}</p>
        <div class="flex items-center gap-1 mt-auto pt-2 border-t border-gray-100 dark:border-gray-800">
          <UIcon name="i-lucide-calendar" class="size-3 text-gray-400" />
          <span class="text-xs text-gray-400">{{ formatDate(proceso.created_at) }}</span>
        </div>
      </UCard>
    </div>

    <UEmpty
      v-else
      icon="i-lucide-clipboard-list"
      title="Sin procesos asignados"
      description="Aún no tienes procesos asignados. Contacta con tu gestor."
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'user', middleware: ['auth'] })

interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  created_at: string
  completed_at: string | null
}

const { data: procesosData } = await useFetch<Proceso[]>('/api/user/procesos')
const procesos = computed(() => procesosData.value ?? [])

const stats = computed(() => [
  {
    label: 'Total',
    value: procesos.value.length,
    icon: 'i-lucide-clipboard-list',
    color: 'text-gray-700 dark:text-gray-300',
    bg: 'bg-gray-100 dark:bg-gray-800',
    progressColor: 'neutral' as const,
  },
  {
    label: 'Pendientes',
    value: procesos.value.filter(p => p.status === 'pendiente').length,
    icon: 'i-lucide-clock',
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950',
    progressColor: 'warning' as const,
  },
  {
    label: 'En progreso',
    value: procesos.value.filter(p => p.status === 'en_progreso').length,
    icon: 'i-lucide-loader-circle',
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-950',
    progressColor: 'info' as const,
  },
  {
    label: 'Completados',
    value: procesos.value.filter(p => p.status === 'completado').length,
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

function statusLabel(status: string) {
  const map: Record<string, string> = { pendiente: 'Pendiente', en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado' }
  return map[status] ?? status
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<template>
  <div class="p-6 max-w-2xl mx-auto space-y-8">
    <!-- Header -->
    <div class="space-y-1">
      <h2 class="text-xl font-bold text-gray-900 dark:text-white">Tu proceso de incorporación</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400">
        Completa cada proceso en orden para finalizar tu incorporación. Haz clic en uno para ver los pasos pendientes.
      </p>
    </div>

    <!-- Process list -->
    <div v-if="procesos.length" class="space-y-2">
      <ULink
        v-for="proceso in procesos"
        :key="proceso.id"
        :to="`/user/procesos/${proceso.id}`"
        class="group flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-sm transition-all"
        :aria-label="`${proceso.titulo} — ${statusLabel(proceso.status)}`"
      >
        <!-- Status icon -->
        <div class="size-10 rounded-xl shrink-0 flex items-center justify-center" :class="statusBg(proceso.status)">
          <UIcon :name="statusIcon(proceso.status)" class="size-5" :class="statusIconColor(proceso.status)" />
        </div>

        <!-- Info -->
        <div class="flex-1 min-w-0">
          <p class="font-semibold text-sm text-gray-900 dark:text-white truncate">{{ proceso.titulo }}</p>
          <p v-if="proceso.descripcion" class="text-xs text-gray-400 truncate mt-0.5">{{ proceso.descripcion }}</p>
          <p class="text-xs text-gray-400 mt-1">Iniciado el {{ formatDate(proceso.created_at) }}</p>
        </div>

        <!-- Action -->
        <div class="flex items-center gap-2 shrink-0">
          <UBadge :color="statusBadgeColor(proceso.status)" variant="subtle" size="sm" :label="statusLabel(proceso.status)" class="hidden sm:flex" />
          <span class="text-xs font-medium" :class="actionColor(proceso.status)">{{ actionLabel(proceso.status) }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-gray-300 dark:text-gray-600 group-hover:text-primary-500 transition-colors" />
        </div>
      </ULink>
    </div>

    <div v-else class="py-16 flex flex-col items-center gap-3 text-center">
      <div class="size-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <UIcon name="i-lucide-clipboard-list" class="size-7 text-gray-400" />
      </div>
      <p class="font-semibold text-gray-700 dark:text-gray-300">Sin procesos asignados</p>
      <p class="text-sm text-gray-400 max-w-xs">Aún no tienes procesos asignados. Contacta con tu gestor para comenzar.</p>
    </div>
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

function statusBg(s: string) {
  const m: Record<string, string> = {
    pendiente: 'bg-amber-50 dark:bg-amber-950',
    en_progreso: 'bg-blue-50 dark:bg-blue-950',
    completado: 'bg-green-50 dark:bg-green-950',
    cancelado: 'bg-gray-100 dark:bg-gray-800',
  }
  return m[s] ?? 'bg-gray-100 dark:bg-gray-800'
}

function statusIcon(s: string) {
  const m: Record<string, string> = {
    pendiente: 'i-lucide-circle-dashed',
    en_progreso: 'i-lucide-loader-circle',
    completado: 'i-lucide-circle-check',
    cancelado: 'i-lucide-circle-x',
  }
  return m[s] ?? 'i-lucide-circle'
}

function statusIconColor(s: string) {
  const m: Record<string, string> = {
    pendiente: 'text-amber-500',
    en_progreso: 'text-blue-500',
    completado: 'text-green-500',
    cancelado: 'text-gray-400',
  }
  return m[s] ?? 'text-gray-400'
}

function statusBadgeColor(s: string) {
  const m: Record<string, string> = { pendiente: 'warning', en_progreso: 'info', completado: 'success', cancelado: 'neutral' }
  return m[s] ?? 'neutral'
}

function statusLabel(s: string) {
  const m: Record<string, string> = { pendiente: 'Pendiente', en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado' }
  return m[s] ?? s
}

function actionLabel(s: string) {
  const m: Record<string, string> = { pendiente: 'Comenzar', en_progreso: 'Continuar', completado: 'Ver', cancelado: 'Ver' }
  return m[s] ?? 'Ver'
}

function actionColor(s: string) {
  const m: Record<string, string> = {
    pendiente: 'text-amber-500',
    en_progreso: 'text-primary-500',
    completado: 'text-gray-400',
    cancelado: 'text-gray-400',
  }
  return m[s] ?? 'text-gray-400'
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

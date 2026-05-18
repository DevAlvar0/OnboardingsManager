<template>
  <div class="p-6 space-y-6 max-w-3xl mx-auto">
    <UButton variant="ghost" color="neutral" icon="i-lucide-arrow-left" size="sm" to="/user">
      Volver
    </UButton>

    <template v-if="proceso">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-xl font-bold text-gray-900 dark:text-white">{{ proceso.titulo }}</h1>
          <p v-if="proceso.descripcion" class="text-sm text-gray-400 mt-1">{{ proceso.descripcion }}</p>
        </div>
        <UBadge
          :color="procesoStatusColor(proceso.status)"
          variant="subtle"
          :icon="procesoStatusIcon(proceso.status)"
          :label="procesoStatusLabel(proceso.status)"
          class="shrink-0 mt-1"
        />
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-gray-700 dark:text-gray-300">Fases</h2>
          <span class="text-xs text-gray-400">{{ completadas }} / {{ proceso.tareas.length }} completadas</span>
        </div>

        <NuxtLink
          v-for="tarea in tareasOrdenadas"
          :key="tarea.id"
          :to="`/user/tareas/${tarea.id}`"
        >
          <UCard class="cursor-pointer hover:shadow-md transition-shadow">
            <div class="flex items-center gap-3">
              <div
                class="size-9 rounded-lg flex items-center justify-center shrink-0"
                :class="tareaIconBg(tarea.status)"
              >
                <UIcon :name="TIPO_ICON[tarea.tipo ?? ''] ?? 'i-lucide-file'" class="size-4" :class="tareaIconColor(tarea.status)" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-900 dark:text-white">
                  {{ TIPO_LABEL[tarea.tipo ?? ''] ?? tarea.descripcion }}
                </p>
                <p v-if="tarea.completed_at && ['completado', 'aprobado'].includes(tarea.status)" class="text-xs text-gray-400">
                  {{ tarea.status === 'aprobado' ? 'Aprobado' : 'Completado' }} el {{ formatDate(tarea.completed_at) }}
                </p>
              </div>
              <UBadge
                :color="STATUS_COLOR[tarea.status] ?? 'neutral'"
                :label="STATUS_LABEL[tarea.status] ?? tarea.status"
                variant="subtle"
                size="xs"
                class="shrink-0"
              />
              <UIcon name="i-lucide-chevron-right" class="size-4 text-gray-300 shrink-0" />
            </div>
          </UCard>
        </NuxtLink>

        <UEmpty
          v-if="!proceso.tareas.length"
          icon="i-lucide-list-checks"
          title="Sin tareas"
          description="Este proceso no tiene tareas asignadas aún."
        />
      </div>
    </template>

    <UAlert
      v-else
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      title="Proceso no encontrado"
      description="Este proceso no existe o no tienes acceso a él."
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'user', middleware: ['auth'] })

interface Tarea {
  id: string
  descripcion: string
  tipo: string | null
  status: string
  completed_at: string | null
}

interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  created_at: string
  completed_at: string | null
  tareas: Tarea[]
}

const TIPO_LABEL: Record<string, string> = {
  datos_personales: 'Datos personales',
  subida_dni: 'Subida del DNI',
  politicas: 'Políticas de empresa',
  firma_contrato: 'Firma del contrato',
}

const TIPO_ICON: Record<string, string> = {
  datos_personales: 'i-lucide-user',
  subida_dni: 'i-lucide-credit-card',
  politicas: 'i-lucide-file-text',
  firma_contrato: 'i-lucide-pen-line',
}

const TIPO_ORDER: Record<string, number> = {
  datos_personales: 1,
  subida_dni: 2,
  politicas: 3,
  firma_contrato: 4,
}

const STATUS_LABEL: Record<string, string> = {
  pendiente: 'Pendiente',
  pendiente_revision: 'En revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  completado: 'Completado',
}

const STATUS_COLOR: Record<string, string> = {
  pendiente: 'neutral',
  pendiente_revision: 'warning',
  aprobado: 'success',
  rechazado: 'error',
  completado: 'success',
}

const route = useRoute()
const { data: proceso } = await useFetch<Proceso>(`/api/user/procesos/${route.params.id}`)

const tareasOrdenadas = computed(() =>
  [...(proceso.value?.tareas ?? [])].sort((a, b) => (TIPO_ORDER[a.tipo ?? ''] ?? 99) - (TIPO_ORDER[b.tipo ?? ''] ?? 99))
)

const completadas = computed(() =>
  proceso.value?.tareas.filter(t => ['completado', 'aprobado'].includes(t.status)).length ?? 0
)

function tareaIconBg(status: string) {
  const map: Record<string, string> = {
    pendiente: 'bg-gray-100 dark:bg-gray-800',
    pendiente_revision: 'bg-amber-50 dark:bg-amber-950',
    aprobado: 'bg-green-50 dark:bg-green-950',
    rechazado: 'bg-red-50 dark:bg-red-950',
    completado: 'bg-green-50 dark:bg-green-950',
  }
  return map[status] ?? 'bg-gray-100 dark:bg-gray-800'
}

function tareaIconColor(status: string) {
  const map: Record<string, string> = {
    pendiente: 'text-gray-400',
    pendiente_revision: 'text-amber-500',
    aprobado: 'text-green-500',
    rechazado: 'text-red-500',
    completado: 'text-green-500',
  }
  return map[status] ?? 'text-gray-400'
}

function procesoStatusColor(status: string) {
  const map: Record<string, string> = { pendiente: 'warning', en_progreso: 'info', completado: 'success', cancelado: 'error' }
  return map[status] ?? 'neutral'
}

function procesoStatusIcon(status: string) {
  const map: Record<string, string> = { pendiente: 'i-lucide-clock', en_progreso: 'i-lucide-loader-circle', completado: 'i-lucide-circle-check', cancelado: 'i-lucide-circle-x' }
  return map[status]
}

function procesoStatusLabel(status: string) {
  const map: Record<string, string> = { pendiente: 'Pendiente', en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado' }
  return map[status] ?? status
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

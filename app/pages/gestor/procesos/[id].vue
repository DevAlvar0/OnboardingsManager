<template>
  <div class="p-6 space-y-6 max-w-5xl mx-auto">
    <!-- Loading -->
    <template v-if="proceso">
      <!-- Header -->
      <div class="flex items-start gap-4">
        <UButton variant="ghost" color="neutral" icon="i-lucide-arrow-left" size="sm" to="/gestor">
          Procesos
        </UButton>
      </div>

      <div class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-xl font-bold text-gray-900 dark:text-white">{{ proceso.titulo }}</h1>
          <p v-if="proceso.descripcion" class="text-sm text-gray-400 mt-1">{{ proceso.descripcion }}</p>
        </div>
        <UBadge
          :color="statusColor(proceso.status)"
          :icon="statusIcon(proceso.status)"
          :label="statusLabel(proceso.status)"
          variant="subtle"
          class="shrink-0 mt-1"
        />
      </div>

      <!-- User card -->
      <UCard>
        <div class="flex items-center gap-4">
          <UAvatar :alt="proceso.usuario?.email ?? ''" size="md" />
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-gray-900 dark:text-white">
              {{ proceso.usuario?.name ? `${proceso.usuario.name} ${proceso.usuario.surname ?? ''}`.trim() : proceso.usuario?.email }}
            </p>
            <p class="text-sm text-gray-400">{{ proceso.usuario?.email }}</p>
          </div>
          <div class="hidden sm:grid grid-cols-3 gap-6 text-sm">
            <div>
              <p class="text-xs text-gray-400 mb-0.5">DNI</p>
              <p class="font-medium text-gray-700 dark:text-gray-300">{{ proceso.usuario?.dni ?? '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-400 mb-0.5">Puesto</p>
              <p class="font-medium text-gray-700 dark:text-gray-300">{{ proceso.usuario?.puesto ?? '—' }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-400 mb-0.5">Nacimiento</p>
              <p class="font-medium text-gray-700 dark:text-gray-300">{{ proceso.usuario?.fecha_nacimiento ?? '—' }}</p>
            </div>
          </div>
        </div>
      </UCard>

      <!-- Progress bar -->
      <div class="space-y-2">
        <div class="flex items-center justify-between text-sm">
          <span class="font-medium text-gray-700 dark:text-gray-300">Fases completadas</span>
          <span class="text-gray-400">{{ aprobadas }} / {{ proceso.tareas.length }}</span>
        </div>
      </div>

      <!-- Tasks -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <UCard v-for="tarea in proceso.tareas" :key="tarea.id">
          <!-- Task header -->
          <div class="flex items-center justify-between gap-3 mb-4">
            <div class="flex items-center gap-2">
              <div class="size-8 rounded-lg flex items-center justify-center shrink-0" :class="TIPO_BG[tarea.tipo ?? ''] ?? 'bg-gray-100 dark:bg-gray-800'">
                <UIcon :name="TIPO_ICON[tarea.tipo ?? ''] ?? 'i-lucide-file'" class="size-4" :class="TIPO_COLOR[tarea.tipo ?? ''] ?? 'text-gray-500'" />
              </div>
              <p class="text-sm font-semibold text-gray-900 dark:text-white">{{ TIPO_LABEL[tarea.tipo ?? ''] ?? tarea.tipo }}</p>
            </div>
            <UBadge
              :color="tareaStatusColor(tarea.status)"
              :label="tareaStatusLabel(tarea.status)"
              :icon="tareaStatusIcon(tarea.status)"
              variant="subtle"
              size="xs"
              class="shrink-0"
            />
          </div>

          <!-- Task content -->
          <div class="space-y-3">
            <!-- datos_personales -->
            <template v-if="tarea.tipo === 'datos_personales'">
              <div class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div><p class="text-xs text-gray-400">Nombre</p><p class="font-medium truncate">{{ proceso.usuario?.name ?? '—' }} {{ proceso.usuario?.surname ?? '' }}</p></div>
                <div><p class="text-xs text-gray-400">DNI/NIE</p><p class="font-medium">{{ proceso.usuario?.dni ?? '—' }}</p></div>
                <div><p class="text-xs text-gray-400">Nacimiento</p><p class="font-medium">{{ proceso.usuario?.fecha_nacimiento ?? '—' }}</p></div>
                <div><p class="text-xs text-gray-400">Puesto</p><p class="font-medium">{{ proceso.usuario?.puesto ?? '—' }}</p></div>
                <div class="col-span-2"><p class="text-xs text-gray-400">Domicilio</p><p class="font-medium">{{ proceso.usuario?.domicilio ?? '—' }}</p></div>
              </div>
            </template>

            <!-- subida_dni -->
            <template v-else-if="tarea.tipo === 'subida_dni'">
              <div v-if="tarea.url_anverso || tarea.url_reverso" class="grid grid-cols-2 gap-2">
                <div>
                  <p class="text-xs text-gray-400 mb-1">Anverso</p>
                  <img v-if="tarea.url_anverso" :src="tarea.url_anverso" class="w-full rounded-lg border border-gray-100 dark:border-gray-800 object-cover" />
                  <div v-else class="h-20 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
                    <UIcon name="i-lucide-image" class="size-5 text-gray-300" />
                  </div>
                </div>
                <div>
                  <p class="text-xs text-gray-400 mb-1">Reverso</p>
                  <img v-if="tarea.url_reverso" :src="tarea.url_reverso" class="w-full rounded-lg border border-gray-100 dark:border-gray-800 object-cover" />
                  <div v-else class="h-20 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
                    <UIcon name="i-lucide-image" class="size-5 text-gray-300" />
                  </div>
                </div>
              </div>
              <p v-else class="text-sm text-gray-400">Sin archivos subidos aún.</p>
            </template>

            <!-- politicas -->
            <template v-else-if="tarea.tipo === 'politicas'">
              <div class="flex items-center gap-2 text-sm">
                <UIcon
                  :name="tarea.status === 'aprobado' ? 'i-lucide-circle-check' : 'i-lucide-circle'"
                  class="size-4 shrink-0"
                  :class="tarea.status === 'aprobado' ? 'text-green-500' : 'text-gray-300'"
                />
                <span class="text-gray-600 dark:text-gray-400">
                  {{ tarea.status === 'aprobado' ? 'Ha aceptado todas las políticas de la empresa.' : 'Pendiente de aceptación.' }}
                </span>
              </div>
            </template>

            <!-- firma_contrato -->
            <template v-else-if="tarea.tipo === 'firma_contrato'">
              <div v-if="tarea.url_firma">
                <p class="text-xs text-gray-400 mb-2">Firma del usuario</p>
                <img :src="tarea.url_firma" alt="Firma" class="max-h-24 rounded-lg border border-gray-100 dark:border-gray-800 bg-white p-1" />
              </div>
              <p v-else class="text-sm text-gray-400">Sin firma registrada aún.</p>
            </template>
          </div>

          <!-- Approve / Reject buttons -->
          <div v-if="tarea.status === 'pendiente_revision'" class="flex gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <UButton
              size="xs"
              color="error"
              variant="soft"
              icon="i-lucide-x"
              :loading="reviewing === tarea.id + 'rechazar'"
              @click="revisar(tarea.id, 'rechazar')"
            >
              Rechazar
            </UButton>
            <UButton
              size="xs"
              color="success"
              icon="i-lucide-check"
              :loading="reviewing === tarea.id + 'aprobar'"
              @click="revisar(tarea.id, 'aprobar')"
            >
              Aprobar
            </UButton>
          </div>

          <p v-else-if="tarea.status === 'pendiente'" class="text-xs text-gray-400 mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
            El usuario aún no ha completado esta fase.
          </p>
        </UCard>
      </div>
    </template>

    <UAlert
      v-else
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      title="Proceso no encontrado"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'gestor', middleware: ['auth'] })

const route = useRoute()
const reviewing = ref<string | null>(null)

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
const TIPO_BG: Record<string, string> = {
  datos_personales: 'bg-blue-50 dark:bg-blue-950',
  subida_dni: 'bg-amber-50 dark:bg-amber-950',
  politicas: 'bg-purple-50 dark:bg-purple-950',
  firma_contrato: 'bg-green-50 dark:bg-green-950',
}
const TIPO_COLOR: Record<string, string> = {
  datos_personales: 'text-blue-600',
  subida_dni: 'text-amber-600',
  politicas: 'text-purple-600',
  firma_contrato: 'text-green-600',
}

const { data: proceso, refresh } = await useFetch<any>(`/api/admin/procesos/${route.params.id}`)

const aprobadas = computed(() =>
  proceso.value?.tareas.filter((t: any) => t.status === 'aprobado').length ?? 0
)

async function revisar(tareaId: string, accion: 'aprobar' | 'rechazar') {
  reviewing.value = tareaId + accion
  try {
    await $fetch(`/api/admin/tareas/${tareaId}/revisar`, { method: 'PATCH', body: { accion } })
    await refresh()
  } finally {
    reviewing.value = null
  }
}

function statusColor(s: string) {
  const m: Record<string, string> = { pendiente: 'warning', en_progreso: 'info', completado: 'success', cancelado: 'error' }
  return m[s] ?? 'neutral'
}
function statusIcon(s: string) {
  const m: Record<string, string> = { pendiente: 'i-lucide-clock', en_progreso: 'i-lucide-loader-circle', completado: 'i-lucide-circle-check', cancelado: 'i-lucide-circle-x' }
  return m[s]
}
function statusLabel(s: string) {
  const m: Record<string, string> = { pendiente: 'Pendiente', en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado' }
  return m[s] ?? s
}
function tareaStatusColor(s: string) {
  const m: Record<string, string> = { pendiente: 'neutral', pendiente_revision: 'warning', aprobado: 'success', rechazado: 'error' }
  return m[s] ?? 'neutral'
}
function tareaStatusLabel(s: string) {
  const m: Record<string, string> = { pendiente: 'Pendiente', pendiente_revision: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }
  return m[s] ?? s
}
function tareaStatusIcon(s: string) {
  const m: Record<string, string> = { pendiente: 'i-lucide-circle', pendiente_revision: 'i-lucide-clock', aprobado: 'i-lucide-circle-check', rechazado: 'i-lucide-circle-x' }
  return m[s]
}
</script>

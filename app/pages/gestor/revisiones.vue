<template>
  <div class="p-6 space-y-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Revisiones pendientes</h2>
        <p class="text-sm text-gray-400 mt-0.5">Tareas enviadas por usuarios que requieren validación</p>
      </div>
      <UBadge v-if="revisiones?.length" :label="`${revisiones.length} pendiente${revisiones.length !== 1 ? 's' : ''}`" color="warning" variant="soft" size="sm" />
    </div>

    <UCard v-if="!revisiones?.length">
      <UEmpty icon="i-lucide-clipboard-check" title="Sin revisiones pendientes" description="No hay tareas esperando validación." />
    </UCard>

    <div v-else class="space-y-3">
      <UCard
        v-for="rev in revisiones"
        :key="rev.id"
        class="cursor-pointer hover:shadow-md transition-shadow"
        @click="openRevision(rev)"
      >
        <div class="flex items-center gap-4">
          <div class="size-9 rounded-lg flex items-center justify-center shrink-0" :class="TIPO_BG[rev.tipo] ?? 'bg-gray-100 dark:bg-gray-800'">
            <UIcon :name="TIPO_ICON[rev.tipo] ?? 'i-lucide-file'" class="size-4" :class="TIPO_COLOR[rev.tipo] ?? 'text-gray-500'" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-gray-900 dark:text-white">{{ TIPO_LABEL[rev.tipo] ?? rev.tipo }}</p>
            <p class="text-xs text-gray-400">
              {{ rev.usuario?.name ? `${rev.usuario.name} ${rev.usuario.surname ?? ''}`.trim() : rev.usuario?.email }}
              · {{ rev.proceso_titulo }}
            </p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-xs text-gray-400">{{ formatDate(rev.completed_at) }}</p>
            <UBadge color="warning" label="En revisión" variant="subtle" size="xs" class="mt-1" />
          </div>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-gray-400 shrink-0" />
        </div>
      </UCard>
    </div>

    <!-- Review modal -->
    <UModal v-model:open="isModalOpen" :title="selectedRev ? (TIPO_LABEL[selectedRev.tipo] ?? selectedRev.tipo) : ''">
      <template #body>
        <div v-if="selectedRev" class="space-y-4">
          <!-- User info -->
          <div class="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
            <UAvatar :alt="selectedRev.usuario?.email ?? ''" size="sm" />
            <div>
              <p class="text-sm font-medium">
                {{ selectedRev.usuario?.name ? `${selectedRev.usuario.name} ${selectedRev.usuario.surname ?? ''}`.trim() : '—' }}
              </p>
              <p class="text-xs text-gray-400">{{ selectedRev.usuario?.email }} · {{ selectedRev.proceso_titulo }}</p>
            </div>
          </div>

          <!-- datos_personales -->
          <template v-if="selectedRev.tipo === 'datos_personales'">
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div><p class="text-xs text-gray-400">DNI / NIE</p><p class="font-medium">{{ selectedRev.usuario?.dni ?? '—' }}</p></div>
              <div><p class="text-xs text-gray-400">Fecha nacimiento</p><p class="font-medium">{{ selectedRev.usuario?.fecha_nacimiento ?? '—' }}</p></div>
              <div class="col-span-2"><p class="text-xs text-gray-400">Domicilio</p><p class="font-medium">{{ selectedRev.usuario?.domicilio ?? '—' }}</p></div>
              <div><p class="text-xs text-gray-400">Puesto</p><p class="font-medium">{{ selectedRev.usuario?.puesto ?? '—' }}</p></div>
            </div>
          </template>

          <!-- subida_dni -->
          <template v-else-if="selectedRev.tipo === 'subida_dni'">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <p class="text-xs text-gray-400 mb-1">Anverso</p>
                <img v-if="fileUrls.url_anverso" :src="fileUrls.url_anverso" class="w-full rounded-lg border border-gray-200 dark:border-gray-700" />
                <p v-else class="text-sm text-gray-400">No disponible</p>
              </div>
              <div>
                <p class="text-xs text-gray-400 mb-1">Reverso</p>
                <img v-if="fileUrls.url_reverso" :src="fileUrls.url_reverso" class="w-full rounded-lg border border-gray-200 dark:border-gray-700" />
                <p v-else class="text-sm text-gray-400">No disponible</p>
              </div>
            </div>
          </template>

          <!-- firma_contrato -->
          <template v-else-if="selectedRev.tipo === 'firma_contrato'">
            <div>
              <p class="text-xs text-gray-400 mb-2">Firma del usuario</p>
              <img v-if="fileUrls.url_firma" :src="fileUrls.url_firma" class="max-h-32 rounded-lg border border-gray-200 dark:border-gray-700 bg-white p-2" />
              <p v-else class="text-sm text-gray-400">No disponible</p>
            </div>
          </template>

          <UAlert v-if="reviewError" color="error" variant="soft" :description="reviewError" />
        </div>
      </template>

      <template v-if="selectedRev" #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="isModalOpen = false">Cancelar</UButton>
          <UButton color="error" variant="soft" icon="i-lucide-x" :loading="reviewing === 'rechazar'" @click="revisar('rechazar')">Rechazar</UButton>
          <UButton color="success" icon="i-lucide-check" :loading="reviewing === 'aprobar'" @click="revisar('aprobar')">Aprobar</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'gestor', middleware: ['auth'] })

interface Usuario {
  id: string
  name: string | null
  surname: string | null
  email: string
  dni: string | null
  fecha_nacimiento: string | null
  domicilio: string | null
  puesto: string | null
}

interface Revision {
  id: string
  tipo: string
  status: string
  proceso_id: string
  completed_at: string
  proceso_titulo: string | null
  usuario: Usuario | null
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

const { data: revisiones, refresh } = await useFetch<Revision[]>('/api/admin/revisiones')

const isModalOpen = ref(false)
const selectedRev = ref<Revision | null>(null)
const loadingFiles = ref(false)
const reviewError = ref('')
const reviewing = ref<'aprobar' | 'rechazar' | null>(null)
const fileUrls = ref<{ url_anverso: string | null; url_reverso: string | null; url_firma: string | null }>({
  url_anverso: null, url_reverso: null, url_firma: null,
})

async function openRevision(rev: Revision) {
  selectedRev.value = rev
  reviewError.value = ''
  fileUrls.value = { url_anverso: null, url_reverso: null, url_firma: null }
  isModalOpen.value = true

  if (['subida_dni', 'firma_contrato'].includes(rev.tipo)) {
    loadingFiles.value = true
    try {
      const data = await $fetch<typeof fileUrls.value>(`/api/admin/tareas/${rev.id}/archivos`)
      fileUrls.value = data
    } finally {
      loadingFiles.value = false
    }
  }
}

async function revisar(accion: 'aprobar' | 'rechazar') {
  if (!selectedRev.value) return
  reviewing.value = accion
  reviewError.value = ''
  try {
    await $fetch(`/api/admin/tareas/${selectedRev.value.id}/revisar`, {
      method: 'PATCH',
      body: { accion },
    })
    isModalOpen.value = false
    await refresh()
  } catch (e: any) {
    reviewError.value = e?.data?.statusMessage ?? 'Error al revisar la tarea.'
  } finally {
    reviewing.value = null
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

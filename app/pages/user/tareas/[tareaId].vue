<template>
  <div class="p-6 max-w-2xl mx-auto space-y-6">
    <template v-if="tarea">
      <UButton
        variant="ghost"
        color="neutral"
        icon="i-lucide-arrow-left"
        size="sm"
        :to="`/user/procesos/${tarea.proceso_id}`"
      >
        {{ tarea.proceso_titulo }}
      </UButton>

      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="size-10 rounded-xl bg-primary-50 dark:bg-primary-950 flex items-center justify-center shrink-0">
            <UIcon :name="TIPO_ICON[tarea.tipo] ?? 'i-lucide-file'" class="size-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h1 class="text-xl font-bold text-gray-900 dark:text-white">{{ TIPO_LABEL[tarea.tipo] ?? tarea.descripcion }}</h1>
            <p class="text-sm text-gray-400">Fase del proceso de incorporación</p>
          </div>
        </div>
        <UBadge
          :color="STATUS_COLOR[tarea.status] ?? 'neutral'"
          :label="STATUS_LABEL[tarea.status] ?? tarea.status"
          :icon="STATUS_ICON[tarea.status]"
          variant="subtle"
          class="shrink-0 mt-1"
        />
      </div>

      <!-- El componente se elige dinámicamente según el tipo de tarea -->
      <component :is="componentMap[tarea.tipo]" :tarea="tarea" @updated="refresh" />

      <UAlert
        v-if="!componentMap[tarea.tipo]"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        title="Tipo de tarea desconocido"
        :description="`tipo: ${tarea.tipo}`"
      />
    </template>

    <UAlert
      v-else
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      title="Tarea no encontrada"
      description="Esta tarea no existe o no tienes acceso a ella."
    />
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import TareaDatosPersonales from '~/components/tareas/TareaDatosPersonales.vue'
import TareaSubidaDni from '~/components/tareas/TareaSubidaDni.vue'
import TareaPoliticas from '~/components/tareas/TareaPoliticas.vue'
import TareaFirmaContrato from '~/components/tareas/TareaFirmaContrato.vue'

definePageMeta({ layout: 'user', middleware: ['auth'] })

const route = useRoute()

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

const STATUS_ICON: Record<string, string> = {
  pendiente: 'i-lucide-circle',
  pendiente_revision: 'i-lucide-clock',
  aprobado: 'i-lucide-circle-check',
  rechazado: 'i-lucide-circle-x',
  completado: 'i-lucide-circle-check',
}

// Mapa tipo → componente: cada tipo de tarea tiene su propio formulario
const componentMap: Record<string, Component> = {
  datos_personales: TareaDatosPersonales,
  subida_dni: TareaSubidaDni,
  politicas: TareaPoliticas,
  firma_contrato: TareaFirmaContrato,
}

// refresh se pasa al componente hijo para que pueda recargar la tarea tras enviar
const { data: tarea, refresh } = await useFetch(`/api/user/tareas/${route.params.tareaId}`)
</script>

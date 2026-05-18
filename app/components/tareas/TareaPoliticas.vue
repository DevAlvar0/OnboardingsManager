<template>
  <div class="space-y-5">
    <UAlert
      v-if="tarea.status === 'aprobado'"
      color="success" variant="soft" icon="i-lucide-circle-check"
      title="Completado"
      description="Has aceptado todas las políticas de la empresa."
    />

    <template v-else>
      <p class="text-sm text-gray-500 dark:text-gray-400">
        Lee y acepta cada una de las siguientes políticas para completar esta fase. Debes marcar todas para continuar.
      </p>

      <UCard>
        <div class="divide-y divide-gray-100 dark:divide-gray-800">
          <label
            v-for="(politica, i) in politicas"
            :key="i"
            class="flex items-start gap-3 py-4 cursor-pointer first:pt-0 last:pb-0"
          >
            <UCheckbox v-model="aceptadas[i]" class="mt-0.5 shrink-0" />
            <span class="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{{ politica }}</span>
          </label>
        </div>
      </UCard>

      <UAlert v-if="errorMsg" color="error" variant="soft" :description="errorMsg" />

      <UButton
        block
        :loading="loading"
        :disabled="!todasAceptadas"
        icon="i-lucide-circle-check"
        @click="submit"
      >
        Aceptar todas las políticas
      </UButton>
    </template>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ tarea: Record<string, any> }>()
const emit = defineEmits<{ updated: [] }>()

const loading = ref(false)
const errorMsg = ref('')

const politicas = [
  'He leído y acepto la política de protección de datos personales de la empresa.',
  'Me comprometo a respetar el reglamento interno y el código de conducta de la empresa.',
  'Acepto las condiciones del período de prueba establecido en mi contrato de trabajo.',
  'Me comprometo a mantener la confidencialidad de la información de la empresa y de sus clientes.',
  'He sido informado/a sobre los protocolos de seguridad y prevención de riesgos laborales.',
  'Confirmo que los datos proporcionados durante el proceso de incorporación son verídicos.',
]

const aceptadas = ref<boolean[]>(politicas.map(() => false))

// El botón de envío solo se habilita cuando el usuario ha marcado todas
const todasAceptadas = computed(() => aceptadas.value.every(Boolean))

async function submit() {
  loading.value = true
  errorMsg.value = ''
  try {
    // Esta tarea se auto-aprueba en el servidor — no requiere revisión del gestor
    await $fetch(`/api/user/tareas/${props.tarea.id}/enviar`, {
      method: 'POST',
      body: {},
    })
    emit('updated')
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al completar la tarea.'
  } finally {
    loading.value = false
  }
}
</script>

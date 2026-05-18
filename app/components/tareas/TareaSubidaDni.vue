<template>
  <div class="space-y-6">
    <UAlert
      v-if="tarea.status === 'pendiente_revision'"
      color="warning" variant="soft" icon="i-lucide-clock"
      title="Pendiente de revisión"
      description="Tus documentos han sido enviados y están siendo revisados."
    />
    <UAlert
      v-else-if="tarea.status === 'aprobado'"
      color="success" variant="soft" icon="i-lucide-circle-check"
      title="Aprobado"
      description="Tu DNI ha sido validado correctamente."
    />
    <UAlert
      v-else-if="tarea.status === 'rechazado'"
      color="error" variant="soft" icon="i-lucide-circle-x"
      title="Rechazado"
      description="Los archivos fueron rechazados. Sube imágenes más claras y vuelve a intentarlo."
    />

    <!-- Already uploaded -->
    <template v-if="hasUploaded">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <UCard>
          <p class="text-xs text-gray-500 mb-2 font-medium">Anverso</p>
          <img :src="tarea.url_dni_anverso" alt="Anverso DNI" class="w-full rounded-lg object-cover max-h-48" />
        </UCard>
        <UCard>
          <p class="text-xs text-gray-500 mb-2 font-medium">Reverso</p>
          <img :src="tarea.url_dni_reverso" alt="Reverso DNI" class="w-full rounded-lg object-cover max-h-48" />
        </UCard>
      </div>
    </template>

    <!-- Upload form -->
    <template v-if="['pendiente', 'rechazado'].includes(tarea.status)">
      <UCard>
        <div class="space-y-5">
          <p class="text-sm text-gray-500">Sube una foto clara de cada lado de tu DNI o NIE. Formatos aceptados: JPG, PNG.</p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div class="space-y-2">
              <p class="text-sm font-medium text-gray-700 dark:text-gray-300">Anverso (parte frontal)</p>
              <label
                class="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 cursor-pointer hover:border-primary-400 transition-colors"
                :class="anversoPreview ? 'border-primary-400' : ''"
              >
                <img v-if="anversoPreview" :src="anversoPreview" class="h-full w-full object-cover rounded-xl" />
                <template v-else>
                  <UIcon name="i-lucide-upload" class="size-6 text-gray-400" />
                  <span class="text-xs text-gray-400">Seleccionar imagen</span>
                </template>
                <input type="file" class="hidden" accept="image/*" @change="handleFile('anverso', $event)" />
              </label>
            </div>

            <div class="space-y-2">
              <p class="text-sm font-medium text-gray-700 dark:text-gray-300">Reverso (parte trasera)</p>
              <label
                class="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 cursor-pointer hover:border-primary-400 transition-colors"
                :class="reversoPreview ? 'border-primary-400' : ''"
              >
                <img v-if="reversoPreview" :src="reversoPreview" class="h-full w-full object-cover rounded-xl" />
                <template v-else>
                  <UIcon name="i-lucide-upload" class="size-6 text-gray-400" />
                  <span class="text-xs text-gray-400">Seleccionar imagen</span>
                </template>
                <input type="file" class="hidden" accept="image/*" @change="handleFile('reverso', $event)" />
              </label>
            </div>
          </div>

          <UAlert v-if="errorMsg" color="error" variant="soft" :description="errorMsg" />

          <UButton
            block
            :loading="loading"
            :disabled="!anversoFile || !reversoFile"
            icon="i-lucide-send"
            @click="submit"
          >
            Enviar documentos
          </UButton>
        </div>
      </UCard>
    </template>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ tarea: Record<string, any> }>()
const emit = defineEmits<{ updated: [] }>()

const loading = ref(false)
const errorMsg = ref('')

const anversoFile = ref<File | null>(null)
const reversoFile = ref<File | null>(null)
const anversoPreview = ref<string | null>(null)
const reversoPreview = ref<string | null>(null)

const hasUploaded = computed(() =>
  props.tarea.url_dni_anverso && props.tarea.url_dni_reverso
)

function handleFile(side: 'anverso' | 'reverso', event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const url = URL.createObjectURL(file)
  if (side === 'anverso') { anversoFile.value = file; anversoPreview.value = url }
  else { reversoFile.value = file; reversoPreview.value = url }
}

async function submit() {
  if (!anversoFile.value || !reversoFile.value) return
  loading.value = true
  errorMsg.value = ''
  try {
    const formData = new FormData()
    formData.append('anverso', anversoFile.value)
    formData.append('reverso', reversoFile.value)
    await $fetch(`/api/user/tareas/${props.tarea.id}/subir-archivos`, {
      method: 'POST',
      body: formData,
    })
    emit('updated')
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al subir los archivos.'
  } finally {
    loading.value = false
  }
}
</script>

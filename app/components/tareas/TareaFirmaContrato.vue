<template>
  <div class="space-y-6">
    <UAlert
      v-if="tarea.status === 'pendiente_revision'"
      color="warning" variant="soft" icon="i-lucide-clock"
      title="Pendiente de revisión"
      description="Tu firma ha sido enviada y está siendo revisada por el gestor."
    />
    <UAlert
      v-else-if="tarea.status === 'aprobado'"
      color="success" variant="soft" icon="i-lucide-circle-check"
      title="Aprobado"
      description="Tu firma del contrato ha sido validada."
    />
    <UAlert
      v-else-if="tarea.status === 'rechazado'"
      color="error" variant="soft" icon="i-lucide-circle-x"
      title="Rechazado"
      description="Tu firma fue rechazada. Por favor, fírmalo de nuevo."
    />

    <!-- Descarga del contrato que el gestor subió al crear el proceso -->
    <UCard>
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="size-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
            <UIcon name="i-lucide-file-text" class="size-5 text-gray-500" />
          </div>
          <div>
            <p class="text-sm font-medium text-gray-900 dark:text-white">Contrato de trabajo</p>
            <p class="text-xs text-gray-400">Lee el documento antes de firmar</p>
          </div>
        </div>
        <UButton
          v-if="tarea.contrato_url"
          :href="tarea.contrato_url"
          target="_blank"
          external
          icon="i-lucide-download"
          size="sm"
          variant="soft"
        >
          Descargar
        </UButton>
        <UBadge v-else color="neutral" variant="subtle" label="No disponible aún" size="sm" />
      </div>
    </UCard>

    <!-- Muestra la firma que ya enviaron si está en revisión o aprobada -->
    <UCard v-if="['pendiente_revision', 'aprobado'].includes(tarea.status) && tarea.url_firma">
      <p class="text-sm text-gray-500 mb-3">Firma guardada:</p>
      <img :src="tarea.url_firma" alt="Firma guardada" class="max-h-32 rounded-lg border border-gray-200 dark:border-gray-700 bg-white p-2" />
    </UCard>

    <!-- Canvas de firma — solo visible si la tarea está pendiente o fue rechazada -->
    <template v-if="['pendiente', 'rechazado'].includes(tarea.status)">
      <UCard>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <p class="text-sm font-medium text-gray-700 dark:text-gray-300">Dibuja tu firma</p>
            <UButton size="xs" variant="ghost" color="neutral" icon="i-lucide-eraser" @click="clearCanvas">
              Limpiar
            </UButton>
          </div>

          <!--
            El canvas tiene dimensiones CSS (w-full h-40) pero los atributos width/height
            se asignan en onMounted con el tamaño real del DOM para evitar distorsión
          -->
          <canvas
            ref="canvasRef"
            class="w-full h-40 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 cursor-crosshair touch-none block"
            @mousedown.prevent="startDraw"
            @mousemove="draw"
            @mouseup="stopDraw"
            @mouseleave="stopDraw"
            @touchstart.prevent="startDraw"
            @touchmove.prevent="draw"
            @touchend.prevent="stopDraw"
          />

          <p class="text-xs text-gray-400">Usa el ratón o tu dedo para dibujar tu firma en el recuadro.</p>

          <UAlert v-if="errorMsg" color="error" variant="soft" :description="errorMsg" />

          <UButton
            block
            :loading="loading"
            :disabled="!hasSigned"
            icon="i-lucide-send"
            @click="submit"
          >
            Guardar firma y enviar
          </UButton>
        </div>
      </UCard>
    </template>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ tarea: Record<string, any> }>()
const emit = defineEmits<{ updated: [] }>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const loading = ref(false)
const errorMsg = ref('')
const hasSigned = ref(false)

let isDrawing = false

onMounted(() => {
  nextTick(() => {
    // Asignamos el tamaño real del canvas después del render para que
    // las coordenadas del ratón coincidan con los píxeles del dibujo
    const canvas = canvasRef.value
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height
  })
})

// Calcula la posición relativa al canvas tanto en mouse como en touch
function getPos(e: MouseEvent | TouchEvent) {
  const canvas = canvasRef.value!
  const rect = canvas.getBoundingClientRect()
  if ('touches' in e) {
    return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }
  }
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function startDraw(e: MouseEvent | TouchEvent) {
  isDrawing = true
  hasSigned.value = true
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return
  const { x, y } = getPos(e)
  ctx.beginPath()
  ctx.moveTo(x, y)
}

function draw(e: MouseEvent | TouchEvent) {
  if (!isDrawing) return
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#1f2937'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const { x, y } = getPos(e)
  ctx.lineTo(x, y)
  ctx.stroke()
}

function stopDraw() {
  isDrawing = false
}

function clearCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  hasSigned.value = false
}

async function submit() {
  const canvas = canvasRef.value
  if (!canvas) return
  loading.value = true
  errorMsg.value = ''
  try {
    // toDataURL exporta el canvas como PNG en base64 — el servidor lo convierte a binario
    const firma_base64 = canvas.toDataURL('image/png')
    await $fetch(`/api/user/tareas/${props.tarea.id}/enviar`, {
      method: 'POST',
      body: { firma_base64 },
    })
    emit('updated')
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al guardar la firma.'
  } finally {
    loading.value = false
  }
}
</script>

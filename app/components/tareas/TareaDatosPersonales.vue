<template>
  <div class="space-y-6">
    <UAlert
      v-if="tarea.status === 'pendiente_revision'"
      color="warning" variant="soft" icon="i-lucide-clock"
      title="Pendiente de revisión"
      description="Tus datos han sido enviados y están siendo revisados por el gestor."
    />
    <UAlert
      v-else-if="tarea.status === 'aprobado'"
      color="success" variant="soft" icon="i-lucide-circle-check"
      title="Aprobado"
      description="Tus datos personales han sido validados."
    />
    <UAlert
      v-else-if="tarea.status === 'rechazado'"
      color="error" variant="soft" icon="i-lucide-circle-x"
      title="Rechazado"
      description="Tus datos fueron rechazados. Revísalos y vuelve a enviarlos."
    />

    <UCard>
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField label="Nombre" required>
            <UInput v-model="form.name" placeholder="Tu nombre" class="w-full" :disabled="readonly" />
          </UFormField>
          <UFormField label="Apellidos" required>
            <UInput v-model="form.surname" placeholder="Tus apellidos" class="w-full" :disabled="readonly" />
          </UFormField>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField label="DNI / NIE" required>
            <UInput v-model="form.dni" placeholder="12345678A" class="w-full" :disabled="readonly" />
          </UFormField>
          <UFormField label="Fecha de nacimiento">
            <UInput v-model="form.fecha_nacimiento" type="date" class="w-full" :disabled="readonly" />
          </UFormField>
        </div>
        <UFormField label="Domicilio">
          <UInput v-model="form.domicilio" placeholder="Calle, número, ciudad" class="w-full" :disabled="readonly" />
        </UFormField>
        <UFormField label="Puesto de trabajo">
          <UInput v-model="form.puesto" placeholder="Tu puesto o cargo" class="w-full" :disabled="readonly" />
        </UFormField>

        <UAlert v-if="errorMsg" color="error" variant="soft" :description="errorMsg" />

        <UButton
          v-if="!readonly"
          block
          :loading="loading"
          icon="i-lucide-send"
          @click="submit"
        >
          Guardar y enviar
        </UButton>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ tarea: Record<string, any> }>()
const emit = defineEmits<{ updated: [] }>()

const supabase = useSupabaseClient()
const authUser = useSupabaseUser()

const loading = ref(false)
const errorMsg = ref('')

const form = reactive({ name: '', surname: '', dni: '', fecha_nacimiento: '', domicilio: '', puesto: '' })

// En revisión o aprobado el formulario es de solo lectura — el usuario no puede modificar
const readonly = computed(() => ['pendiente_revision', 'aprobado'].includes(props.tarea.status))

onMounted(async () => {
  if (!authUser.value?.id) return
  // Pre-rellenamos con los datos que ya tiene el usuario en la BD
  const { data } = await supabase
    .from('users')
    .select('name, surname, dni, fecha_nacimiento, domicilio, puesto')
    .eq('id', authUser.value.id)
    .single()
  if (data) {
    Object.assign(form, {
      name: data.name ?? '',
      surname: data.surname ?? '',
      dni: data.dni ?? '',
      fecha_nacimiento: data.fecha_nacimiento ?? '',
      domicilio: data.domicilio ?? '',
      puesto: data.puesto ?? '',
    })
  }
})

async function submit() {
  if (!form.name || !form.surname || !form.dni) {
    errorMsg.value = 'Nombre, apellidos y DNI son obligatorios.'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    await $fetch(`/api/user/tareas/${props.tarea.id}/enviar`, {
      method: 'POST',
      body: { ...form },
    })
    emit('updated') // avisa a la página padre para recargar el estado de la tarea
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al guardar los datos.'
  } finally {
    loading.value = false
  }
}
</script>

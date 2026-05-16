<template>
  <div class="p-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Procesos</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Gestión de procesos del sistema</p>
      </div>
      <UButton icon="i-lucide-plus" @click="openCreate">Nuevo proceso</UButton>
    </div>

    <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
      <UTable :data="procesos" :columns="columns" :loading="loading">
        <template #status-cell="{ row }">
          <UBadge :color="statusColor(row.original.status)" variant="subtle" size="sm">
            {{ statusLabel(row.original.status) }}
          </UBadge>
        </template>
        <template #usuario-cell="{ row }">
          <span class="text-sm text-gray-700 dark:text-gray-300">
            {{ [row.original.users?.name, row.original.users?.surname].filter(Boolean).join(' ') || row.original.users?.email || '—' }}
          </span>
        </template>
        <template #acciones-cell="{ row }">
          <div class="flex gap-1">
            <UButton size="xs" variant="ghost" icon="i-lucide-pencil" @click="openEdit(row.original)" />
            <UButton size="xs" variant="ghost" color="error" icon="i-lucide-trash-2" @click="deleteProceso(row.original.id)" />
          </div>
        </template>
        <template #empty>
          <div class="py-10 text-center text-sm text-gray-500">No hay procesos. Crea uno nuevo.</div>
        </template>
      </UTable>
    </div>

    <UModal v-model:open="isModalOpen">
      <UCard>
        <template #header>
          <p class="text-base font-semibold text-gray-900 dark:text-white">
            {{ isEditing ? 'Editar proceso' : 'Nuevo proceso' }}
          </p>
        </template>

        <div class="space-y-4 p-1">
          <UFormField label="Título" required>
            <UInput v-model="form.titulo" placeholder="Título del proceso" class="w-full" />
          </UFormField>
          <UFormField label="Descripción">
            <UTextarea v-model="form.descripcion" placeholder="Descripción opcional" class="w-full" />
          </UFormField>
          <UFormField label="Estado">
            <USelect v-model="form.status" :items="statusOptions" class="w-full" />
          </UFormField>
          <UFormField label="Usuario asignado" required>
            <USelect v-model="form.user_id" :items="usuarioOptions" placeholder="Selecciona un usuario" class="w-full" />
          </UFormField>
        </div>

        <UAlert v-if="formError" color="error" :description="formError" class="mt-4" />

        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton variant="ghost" color="neutral" @click="isModalOpen = false">Cancelar</UButton>
            <UButton :loading="saving" @click="saveProceso">
              {{ isEditing ? 'Guardar cambios' : 'Crear proceso' }}
            </UButton>
          </div>
        </template>
      </UCard>
    </UModal>
  </div>
</template>

<script setup lang="ts">
interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  user_id: string
  created_at: string
  completed_at: string | null
  users: { name: string | null; surname: string | null; email: string } | null
}

interface Usuario {
  id: string
  email: string
  name: string | null
  surname: string | null
}

const supabase = useSupabaseClient()
const loading = ref(false)
const saving = ref(false)
const isModalOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const formError = ref('')
const procesos = ref<Proceso[]>([])
const usuarios = ref<Usuario[]>([])

const form = reactive({
  titulo: '',
  descripcion: '',
  status: 'pendiente',
  user_id: '',
})

const columns = [
  { accessorKey: 'titulo', header: 'Título' },
  { accessorKey: 'descripcion', header: 'Descripción' },
  { id: 'status', accessorKey: 'status', header: 'Estado' },
  { id: 'usuario', header: 'Usuario' },
  { id: 'acciones', header: '' },
]

const statusOptions = [
  { label: 'Pendiente', value: 'pendiente' },
  { label: 'En progreso', value: 'en_progreso' },
  { label: 'Completado', value: 'completado' },
  { label: 'Cancelado', value: 'cancelado' },
]

const usuarioOptions = computed(() =>
  usuarios.value.map(u => ({
    label: [u.name, u.surname].filter(Boolean).join(' ') || u.email,
    value: u.id,
  }))
)

function statusColor(status: string) {
  const map: Record<string, string> = {
    pendiente: 'warning',
    en_progreso: 'info',
    completado: 'success',
    cancelado: 'error',
  }
  return map[status] ?? 'neutral'
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado',
    cancelado: 'Cancelado',
  }
  return map[status] ?? status
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  formError.value = ''
  Object.assign(form, { titulo: '', descripcion: '', status: 'pendiente', user_id: '' })
  isModalOpen.value = true
}

function openEdit(proceso: Proceso) {
  isEditing.value = true
  editingId.value = proceso.id
  formError.value = ''
  Object.assign(form, {
    titulo: proceso.titulo,
    descripcion: proceso.descripcion ?? '',
    status: proceso.status,
    user_id: proceso.user_id,
  })
  isModalOpen.value = true
}

async function saveProceso() {
  if (!form.titulo.trim()) {
    formError.value = 'El título es obligatorio'
    return
  }
  if (!form.user_id) {
    formError.value = 'Debes asignar un usuario'
    return
  }

  saving.value = true
  formError.value = ''

  const payload: Record<string, unknown> = {
    titulo: form.titulo.trim(),
    descripcion: form.descripcion.trim() || null,
    status: form.status,
    user_id: form.user_id,
    completed_at: form.status === 'completado' ? new Date().toISOString() : null,
  }

  if (isEditing.value && editingId.value) {
    const { error } = await supabase.from('procesos').update(payload).eq('id', editingId.value)
    if (error) { formError.value = error.message; saving.value = false; return }
  } else {
    const { error } = await supabase.from('procesos').insert(payload)
    if (error) { formError.value = error.message; saving.value = false; return }
  }

  saving.value = false
  isModalOpen.value = false
  await fetchProcesos()
}

async function deleteProceso(id: string) {
  if (!confirm('¿Eliminar este proceso?')) return
  await supabase.from('procesos').delete().eq('id', id)
  await fetchProcesos()
}

async function fetchProcesos() {
  loading.value = true
  const { data } = await supabase
    .from('procesos')
    .select('*, users(name, surname, email)')
    .order('created_at', { ascending: false })
  procesos.value = (data as Proceso[]) ?? []
  loading.value = false
}

async function fetchUsuarios() {
  const { data } = await supabase
    .from('users')
    .select('id, name, surname, email')
    .eq('rol', 'usuario')
  usuarios.value = (data as Usuario[]) ?? []
}

onMounted(() => {
  fetchProcesos()
  fetchUsuarios()
})
</script>

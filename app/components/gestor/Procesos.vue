<template>
  <div class="p-6 space-y-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Procesos</h2>
        <p class="text-sm text-gray-400 mt-0.5">Gestión de procesos de incorporación</p>
      </div>
      <UButton icon="i-lucide-plus" size="sm" @click="openCreate">Nuevo proceso</UButton>
    </div>

    <UCard>
      <UTable :data="procesos" :columns="columns" :loading="loading">
        <template #usuario-cell="{ row }">
          <UUser
            v-if="row.original.users"
            :name="[row.original.users.name, row.original.users.surname].filter(Boolean).join(' ') || row.original.users.email"
            :description="row.original.users.email"
            :avatar="{ alt: row.original.users.email || '', size: 'xs' }"
            size="xs"
          />
          <span v-else class="text-sm text-gray-400">—</span>
        </template>

        <template #status-cell="{ row }">
          <UBadge
            :color="statusColor(row.original.status)"
            :icon="statusIcon(row.original.status)"
            variant="subtle"
            size="sm"
          >
            {{ statusLabel(row.original.status) }}
          </UBadge>
        </template>

        <template #progreso-cell="{ row }">
          <div class="flex items-center gap-2 min-w-28">
            <span class="text-xs text-gray-400 shrink-0 tabular-nums">
              {{ getProgress(row.original).aprobadas }}/{{ getProgress(row.original).total }}
            </span>
          </div>
        </template>

        <template #acciones-cell="{ row }">
          <div class="flex items-center gap-1">
            <UTooltip text="Ver detalles" :content="{ side: 'top' }">
              <UButton size="xs" variant="ghost" color="primary" icon="i-lucide-arrow-right" :to="`/gestor/procesos/${row.original.id}`" />
            </UTooltip>
            <UTooltip text="Editar" :content="{ side: 'top' }">
              <UButton size="xs" variant="ghost" color="neutral" icon="i-lucide-pencil" @click="openEdit(row.original)" />
            </UTooltip>
            <UTooltip text="Eliminar" :content="{ side: 'top' }">
              <UButton size="xs" variant="ghost" color="error" icon="i-lucide-trash-2" @click="confirmDelete(row.original)" />
            </UTooltip>
          </div>
        </template>

        <template #empty>
          <UEmpty
            icon="i-lucide-clipboard-list"
            title="Sin procesos"
            description="No hay procesos aún. Crea el primero."
            :actions="[{ label: 'Nuevo proceso', icon: 'i-lucide-plus', onClick: openCreate }]"
          />
        </template>
      </UTable>
    </UCard>

    <!-- Create / Edit modal -->
    <UModal v-model:open="isModalOpen" :title="isEditing ? 'Editar proceso' : 'Nuevo proceso'">
      <template #body>
        <div class="space-y-4">
          <UFormField label="Título" required>
            <UInput v-model="form.titulo" placeholder="Título del proceso" class="w-full" />
          </UFormField>
          <UFormField label="Descripción">
            <UTextarea v-model="form.descripcion" placeholder="Descripción opcional" class="w-full" :rows="3" />
          </UFormField>
          <div class="grid grid-cols-2 gap-4">
            <UFormField label="Usuario asignado" required class="col-span-2">
              <USelect v-model="form.user_id" :items="usuarioOptions" placeholder="Selecciona un usuario…" class="w-full" />
            </UFormField>
          </div>
          <UFormField v-if="!isEditing" label="Contrato (PDF)" required>
            <div
              class="flex items-center gap-3 px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 cursor-pointer hover:border-primary-400 transition-colors"
              @click="fileInputRef?.click()"
            >
              <UIcon name="i-lucide-file-text" class="size-5 shrink-0" :class="contractFile ? 'text-primary-500' : 'text-gray-400'" />
              <span class="text-sm truncate" :class="contractFile ? 'text-gray-900 dark:text-white' : 'text-gray-400'">
                {{ contractFile ? contractFile.name : 'Selecciona un archivo PDF…' }}
              </span>
            </div>
            <input ref="fileInputRef" type="file" accept=".pdf,application/pdf" class="hidden" @change="onFileChange" />
          </UFormField>
          <UAlert v-if="formError" color="error" variant="soft" icon="i-lucide-circle-alert" :description="formError" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="isModalOpen = false">Cancelar</UButton>
          <UButton :loading="saving" @click="saveProceso">
            {{ isEditing ? 'Guardar cambios' : 'Crear proceso' }}
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Delete modal -->
    <UModal v-model:open="isDeleteOpen" title="Eliminar proceso">
      <template #body>
        <UAlert
          color="error"
          variant="soft"
          icon="i-lucide-triangle-alert"
          title="¿Confirmas la eliminación?"
          :description="`Se eliminará «${deletingProceso?.titulo}» y todas sus tareas. Esta acción no se puede deshacer.`"
        />
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="isDeleteOpen = false">Cancelar</UButton>
          <UButton color="error" :loading="deleting" @click="deleteProceso">Eliminar</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
interface TareaResumen { id: string; status: string }

interface Proceso {
  id: string
  titulo: string
  descripcion: string | null
  status: string
  user_id: string
  created_at: string
  completed_at: string | null
  users: { name: string | null; surname: string | null; email: string } | null
  tareas: TareaResumen[]
}

interface Usuario { id: string; email: string; name: string | null; surname: string | null }

const supabase = useSupabaseClient()
const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const isModalOpen = ref(false)
const isDeleteOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const deletingProceso = ref<Proceso | null>(null)
const formError = ref('')
const procesos = ref<Proceso[]>([])
const usuarios = ref<Usuario[]>([])
const contractFile = ref<File | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  contractFile.value = input.files?.[0] ?? null
}

const form = reactive({ titulo: '', descripcion: '', status: 'pendiente', user_id: '' })

const columns = [
  { id: 'usuario', header: 'Usuario' },
  { accessorKey: 'titulo', header: 'Título' },
  { id: 'status', accessorKey: 'status', header: 'Estado' },
  { id: 'progreso', header: 'Progreso' },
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

function getProgress(proceso: Proceso) {
  const tareas = proceso.tareas ?? []
  const aprobadas = tareas.filter(t => t.status === 'aprobado').length
  return { aprobadas, total: tareas.length, pct: tareas.length ? (aprobadas / tareas.length) * 100 : 0 }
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

function openCreate() {
  isEditing.value = false
  editingId.value = null
  formError.value = ''
  contractFile.value = null
  if (fileInputRef.value) fileInputRef.value.value = ''
  Object.assign(form, { titulo: '', descripcion: '', status: 'pendiente', user_id: '' })
  isModalOpen.value = true
}

function openEdit(p: Proceso) {
  isEditing.value = true
  editingId.value = p.id
  formError.value = ''
  Object.assign(form, { titulo: p.titulo, descripcion: p.descripcion ?? '', status: p.status, user_id: p.user_id })
  isModalOpen.value = true
}

function confirmDelete(p: Proceso) {
  deletingProceso.value = p
  isDeleteOpen.value = true
}

async function saveProceso() {
  if (!form.titulo.trim()) { formError.value = 'El título es obligatorio'; return }
  if (!form.user_id) { formError.value = 'Debes asignar un usuario'; return }
  if (!isEditing.value && !contractFile.value) { formError.value = 'El contrato es obligatorio'; return }
  saving.value = true
  formError.value = ''
  try {
    if (isEditing.value && editingId.value) {
      const payload: Record<string, unknown> = {
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim() || null,
        user_id: form.user_id,
      }
      const { error } = await supabase.from('procesos').update(payload).eq('id', editingId.value)
      if (error) throw new Error(error.message)
    } else {
      const fd = new FormData()
      fd.append('titulo', form.titulo.trim())
      if (form.descripcion.trim()) fd.append('descripcion', form.descripcion.trim())
      fd.append('user_id', form.user_id)
      fd.append('contrato', contractFile.value!)
      await $fetch('/api/admin/procesos', { method: 'POST', body: fd })
    }
    isModalOpen.value = false
    await fetchProcesos()
  } catch (e: any) {
    formError.value = e?.data?.statusMessage ?? e?.message ?? 'Error al guardar'
  } finally {
    saving.value = false
  }
}

async function deleteProceso() {
  if (!deletingProceso.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/procesos/${deletingProceso.value.id}`, { method: 'DELETE' })
    isDeleteOpen.value = false
    await fetchProcesos()
  } catch (e: any) {
    console.error('Error al eliminar proceso:', e?.data?.statusMessage ?? e?.message)
  } finally {
    deleting.value = false
  }
}

async function fetchProcesos() {
  loading.value = true
  const { data } = await supabase
    .from('procesos')
    .select('*, users(name, surname, email), tareas(id, status)')
    .order('created_at', { ascending: false })
  procesos.value = (data as Proceso[]) ?? []
  loading.value = false
}

async function fetchUsuarios() {
  const { data } = await supabase.from('users').select('id, name, surname, email')
  usuarios.value = (data as Usuario[]) ?? []
}

onMounted(() => { fetchProcesos(); fetchUsuarios() })
</script>

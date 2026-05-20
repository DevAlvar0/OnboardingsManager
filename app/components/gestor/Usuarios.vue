<template>
  <div class="p-6 space-y-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Usuarios</h2>
        <p class="text-sm text-gray-400 mt-0.5">Gestión de usuarios del sistema</p>
      </div>
      <UButton icon="i-lucide-user-plus" size="sm" @click="openCreate">Nuevo usuario</UButton>
    </div>

    <UCard>
      <UTable :data="usuarios" :columns="columns" :loading="loading">
        <template #nombre-cell="{ row }">
          <UUser
            :name="[row.original.name, row.original.surname].filter(Boolean).join(' ') || '—'"
            :description="row.original.puesto || undefined"
            :avatar="{ alt: row.original.email, size: 'xs' }"
            size="xs"
          />
        </template>

        <template #rol-cell="{ row }">
          <UBadge
            :color="row.original.rol === 'gestor' ? 'warning' : 'info'"
            :icon="row.original.rol === 'gestor' ? 'i-lucide-shield' : 'i-lucide-user'"
            variant="subtle"
            size="sm"
          >
            {{ row.original.rol === 'gestor' ? 'Gestor' : 'Usuario' }}
          </UBadge>
        </template>

        <template #acciones-cell="{ row }">
          <div class="flex items-center gap-1">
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
            icon="i-lucide-users"
            title="Sin usuarios"
            description="No hay usuarios registrados. Crea el primero."
            :actions="[{ label: 'Nuevo usuario', icon: 'i-lucide-user-plus', onClick: openCreate }]"
          />
        </template>
      </UTable>
    </UCard>

    <!-- Create / Edit modal -->
    <UModal v-model:open="isModalOpen" :title="isEditing ? 'Editar usuario' : 'Nuevo usuario'">
      <template #body>
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <UFormField label="Nombre">
              <UInput v-model="form.name" placeholder="Nombre" class="w-full" />
            </UFormField>
            <UFormField label="Apellidos">
              <UInput v-model="form.surname" placeholder="Apellidos" class="w-full" />
            </UFormField>
          </div>

          <UFormField label="Email" required>
            <UInput v-model="form.email" type="email" placeholder="correo@empresa.com" class="w-full" :disabled="isEditing" />
          </UFormField>

          <UFormField v-if="!isEditing" label="Contraseña" required>
            <UInput v-model="form.password" type="password" placeholder="Contraseña temporal" class="w-full" />
          </UFormField>

          <div class="grid grid-cols-2 gap-4">
            <UFormField label="DNI / NIE">
              <UInput v-model="form.dni" placeholder="12345678A" class="w-full" />
            </UFormField>
            <UFormField label="Fecha de nacimiento">
              <UInput v-model="form.fecha_nacimiento" type="date" class="w-full" />
            </UFormField>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <UFormField label="Puesto">
              <UInput v-model="form.puesto" placeholder="Puesto o cargo" class="w-full" />
            </UFormField>
            <UFormField label="Rol">
              <USelect v-model="form.rol" :items="rolOptions" class="w-full" />
            </UFormField>
          </div>

          <UFormField label="Domicilio">
            <UInput v-model="form.domicilio" placeholder="Calle, número, ciudad" class="w-full" />
          </UFormField>

          <UAlert v-if="errorMsg" color="error" variant="soft" icon="i-lucide-circle-alert" :description="errorMsg" />
        </div>
      </template>

      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="isModalOpen = false">Cancelar</UButton>
          <UButton :loading="saving" @click="saveUsuario">
            {{ isEditing ? 'Guardar cambios' : 'Crear usuario' }}
          </UButton>
        </div>
      </template>
    </UModal>

    <!-- Delete confirmation modal -->
    <UModal v-model:open="isDeleteOpen" title="Eliminar usuario">
      <template #body>
        <UAlert
          color="error"
          variant="soft"
          icon="i-lucide-triangle-alert"
          title="¿Confirmas la eliminación?"
          :description="`Se eliminará la cuenta de ${deletingUsuario?.email}. Esta acción no se puede deshacer.`"
        />
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="isDeleteOpen = false">Cancelar</UButton>
          <UButton color="error" :loading="deleting" @click="deleteUsuario">Eliminar</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
interface Usuario {
  id: string
  email: string
  name: string | null
  surname: string | null
  dni: string | null
  puesto: string | null
  fecha_nacimiento: string | null
  domicilio: string | null
  rol: string
}

const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const isModalOpen = ref(false)
const isDeleteOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const deletingUsuario = ref<Usuario | null>(null)
const errorMsg = ref('')
const usuarios = ref<Usuario[]>([])

const form = reactive({
  email: '', password: '', name: '', surname: '',
  dni: '', puesto: '', fecha_nacimiento: '', domicilio: '', rol: 'usuario',
})

const columns = [
  { id: 'nombre', header: 'Nombre' },
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'dni', header: 'DNI' },
  { id: 'rol', accessorKey: 'rol', header: 'Rol' },
  { id: 'acciones', header: '' },
]

const rolOptions = [
  { label: 'Usuario', value: 'usuario' },
  { label: 'Gestor', value: 'gestor' },
]

function openCreate() {
  isEditing.value = false
  editingId.value = null
  errorMsg.value = ''
  Object.assign(form, { email: '', password: '', name: '', surname: '', dni: '', puesto: '', fecha_nacimiento: '', domicilio: '', rol: 'usuario' })
  isModalOpen.value = true
}

function openEdit(u: Usuario) {
  isEditing.value = true
  editingId.value = u.id
  errorMsg.value = ''
  Object.assign(form, {
    email: u.email,
    password: '',
    name: u.name ?? '',
    surname: u.surname ?? '',
    dni: u.dni ?? '',
    puesto: u.puesto ?? '',
    fecha_nacimiento: u.fecha_nacimiento ?? '',
    domicilio: u.domicilio ?? '',
    rol: u.rol,
  })
  isModalOpen.value = true
}

function confirmDelete(u: Usuario) {
  deletingUsuario.value = u
  isDeleteOpen.value = true
}

async function saveUsuario() {
  if (!form.email.trim()) { errorMsg.value = 'El email es obligatorio'; return }
  saving.value = true
  errorMsg.value = ''
  try {
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/admin/users/${editingId.value}`, {
        method: 'PATCH',
        body: { name: form.name, surname: form.surname, dni: form.dni, puesto: form.puesto, rol: form.rol, fecha_nacimiento: form.fecha_nacimiento, domicilio: form.domicilio },
      })
    } else {
      if (!form.password.trim()) { errorMsg.value = 'La contraseña es obligatoria'; saving.value = false; return }
      await $fetch('/api/admin/users', {
        method: 'POST',
        body: { email: form.email, password: form.password, name: form.name, surname: form.surname, dni: form.dni, puesto: form.puesto, rol: form.rol },
      })
    }
    isModalOpen.value = false
    await fetchUsuarios()
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al guardar el usuario'
  } finally {
    saving.value = false
  }
}

async function deleteUsuario() {
  if (!deletingUsuario.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/users/${deletingUsuario.value.id}`, { method: 'DELETE' })
    isDeleteOpen.value = false
    await fetchUsuarios()
  } catch (e: any) {
    errorMsg.value = e?.data?.statusMessage ?? 'Error al eliminar el usuario'
  } finally {
    deleting.value = false
  }
}

async function fetchUsuarios() {
  loading.value = true
  const data = await $fetch<Usuario[]>('/api/admin/users')
  usuarios.value = data ?? []
  loading.value = false
}

onMounted(fetchUsuarios)
</script>

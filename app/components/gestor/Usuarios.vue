<template>
  <div class="p-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Usuarios</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Gestión de usuarios del sistema</p>
      </div>
      <UButton icon="i-lucide-user-plus" @click="openCreate">Nuevo usuario</UButton>
    </div>

    <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
      <UTable :data="usuarios" :columns="columns" :loading="loading">
        <template #nombre-cell="{ row }">
          <span class="text-sm font-medium text-gray-800 dark:text-gray-200">
            {{ [row.original.name, row.original.surname].filter(Boolean).join(' ') || '—' }}
          </span>
        </template>
        <template #rol-cell="{ row }">
          <UBadge :color="row.original.rol === 'gestor' ? 'warning' : 'info'" variant="subtle" size="sm">
            {{ row.original.rol === 'gestor' ? 'Gestor' : 'Usuario' }}
          </UBadge>
        </template>
        <template #acciones-cell="{ row }">
          <div class="flex gap-1">
            <UButton size="xs" variant="ghost" icon="i-lucide-pencil" @click="openEdit(row.original)" />
            <UButton size="xs" variant="ghost" color="error" icon="i-lucide-trash-2" @click="deleteUsuario(row.original.id)" />
          </div>
        </template>
        <template #empty>
          <div class="py-10 text-center text-sm text-gray-500">No hay usuarios registrados.</div>
        </template>
      </UTable>
    </div>

    <UModal v-model:open="isModalOpen">
      <UCard>
        <template #header>
          <p class="text-base font-semibold text-gray-900 dark:text-white">
            {{ isEditing ? 'Editar usuario' : 'Nuevo usuario' }}
          </p>
        </template>

        <div class="space-y-4 p-1">
          <div class="grid grid-cols-2 gap-4">
            <UFormField label="Nombre">
              <UInput v-model="form.name" placeholder="Nombre" class="w-full" />
            </UFormField>
            <UFormField label="Apellidos">
              <UInput v-model="form.surname" placeholder="Apellidos" class="w-full" />
            </UFormField>
          </div>
          <UFormField label="DNI">
            <UInput v-model="form.dni" placeholder="12345678A" class="w-full" />
          </UFormField>
          <UFormField label="Email" required>
            <UInput v-model="form.email" type="email" placeholder="correo@ejemplo.com" class="w-full" :disabled="isEditing" />
          </UFormField>
          <UFormField v-if="!isEditing" label="Contraseña" required>
            <UInput v-model="form.password" type="password" placeholder="Contraseña" class="w-full" />
          </UFormField>
          <UFormField label="Puesto">
            <UInput v-model="form.puesto" placeholder="Puesto o cargo" class="w-full" />
          </UFormField>
          <UFormField label="Rol">
            <USelect v-model="form.rol" :items="rolOptions" class="w-full" />
          </UFormField>
        </div>

        <UAlert v-if="errorMsg" color="error" :description="errorMsg" class="mt-4" />

        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton variant="ghost" color="neutral" @click="isModalOpen = false">Cancelar</UButton>
            <UButton :loading="saving" @click="saveUsuario">
              {{ isEditing ? 'Guardar cambios' : 'Crear usuario' }}
            </UButton>
          </div>
        </template>
      </UCard>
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
  rol: string
}

const supabase = useSupabaseClient()
const loading = ref(false)
const saving = ref(false)
const isModalOpen = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const errorMsg = ref('')
const usuarios = ref<Usuario[]>([])

const form = reactive({
  name: '',
  surname: '',
  dni: '',
  email: '',
  password: '',
  puesto: '',
  rol: 'usuario',
})

const columns = [
  { id: 'nombre', header: 'Nombre' },
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'dni', header: 'DNI' },
  { accessorKey: 'puesto', header: 'Puesto' },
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
  Object.assign(form, { name: '', surname: '', dni: '', email: '', password: '', puesto: '', rol: 'usuario' })
  isModalOpen.value = true
}

function openEdit(usuario: Usuario) {
  isEditing.value = true
  editingId.value = usuario.id
  errorMsg.value = ''
  Object.assign(form, {
    name: usuario.name ?? '',
    surname: usuario.surname ?? '',
    dni: usuario.dni ?? '',
    email: usuario.email,
    password: '',
    puesto: usuario.puesto ?? '',
    rol: usuario.rol,
  })
  isModalOpen.value = true
}

async function saveUsuario() {
  if (!form.email.trim()) return
  saving.value = true
  errorMsg.value = ''

  if (isEditing.value && editingId.value) {
    const { error } = await supabase
      .from('users')
      .update({
        name: form.name || null,
        surname: form.surname || null,
        dni: form.dni || null,
        puesto: form.puesto || null,
        rol: form.rol,
      })
      .eq('id', editingId.value)

    if (error) {
      errorMsg.value = error.message
    } else {
      isModalOpen.value = false
      await fetchUsuarios()
    }
  } else {
    if (!form.password) {
      errorMsg.value = 'La contraseña es obligatoria'
      saving.value = false
      return
    }
    try {
      await $fetch('/api/admin/users', {
        method: 'POST',
        body: {
          email: form.email,
          password: form.password,
          name: form.name,
          surname: form.surname,
          dni: form.dni,
          puesto: form.puesto,
          rol: form.rol,
        },
      })
      isModalOpen.value = false
      await fetchUsuarios()
    } catch (e: any) {
      errorMsg.value = e?.data?.statusMessage || 'Error al crear el usuario'
    }
  }

  saving.value = false
}

async function deleteUsuario(id: string) {
  if (!confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) return

  try {
    await $fetch(`/api/admin/users/${id}`, { method: 'DELETE' })
    await fetchUsuarios()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Error al eliminar el usuario')
  }
}

async function fetchUsuarios() {
  loading.value = true
  const { data } = await supabase
    .from('users')
    .select('id, email, name, surname, dni, puesto, rol')
    .order('email', { ascending: true })
  usuarios.value = (data as Usuario[]) ?? []
  loading.value = false
}

onMounted(fetchUsuarios)
</script>

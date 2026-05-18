# CLAUDE.md

Este archivo proporciona orientación a Claude Code (claude.ai/code) cuando trabaja con el código de este repositorio.

## Comandos

```bash
pnpm dev          # Servidor de desarrollo
pnpm build        # Compilar para producción
pnpm preview      # Vista previa de la build
pnpm lint         # Ejecutar ESLint
pnpm typecheck    # Comprobación de tipos con vue-tsc
```

## Arquitectura

**Stack:** Nuxt 4 · Nuxt UI v4 · @nuxtjs/supabase · Tailwind CSS v4

La app es un gestor de onboarding de empleados con dos roles: `gestor` (manager) y `usuario` (empleado). El rol se almacena en `user_metadata.rol` del usuario de Supabase Auth.

---

## Auth y rutas

Dos middlewares de ruta controlan el acceso:

- `app/middleware/auth.ts` — protege todas las páginas protegidas. Llama a `supabase.auth.getUser()` (nunca `getSession()`), redirige a `/login` si no hay sesión, y aplica protección por rol (`/gestor/*` requiere `gestor`, `/user/*` requiere `usuario`).
- `app/middleware/guest.ts` — usado en `/login`. Redirige a usuarios ya autenticados a su home según rol.

`app/composables/useAuthRedirect.ts` expone `redirectByRole()`, usado tras el login para navegar a `/gestor` o `/user`.

**Regla importante:** usar siempre `getUser()` (valida el JWT contra los servidores de Supabase). `getSession()` lee de cookies sin validar y es inseguro en contexto SSR.

---

## Páginas y layouts

| Ruta | Layout | Rol |
|------|--------|-----|
| `/login` | — | público |
| `/confirm` | — | callback OAuth |
| `/` | — | redirige según rol |
| `/gestor` | `gestor` | gestor |
| `/gestor/usuarios` | `gestor` | gestor |
| `/gestor/revisiones` | `gestor` | gestor |
| `/gestor/procesos/[id]` | `gestor` | gestor |
| `/user` | `user` | usuario |
| `/user/procesos/[id]` | `user` | usuario |
| `/user/tareas/[tareaId]` | `user` | usuario |

Los layouts (`app/layouts/gestor.vue`, `app/layouts/user.vue`) usan `UDashboardGroup` + `UDashboardPanel` con header personalizado (`h-16`) y footer (`AppFooter.vue`). El layout del gestor tiene un sidebar (`UDashboardSidebar`, ancho `w-64`) con navegación centrada tipo columna.

**Importante sobre routing anidado:** la página de tareas está en `/user/tareas/[tareaId]` (no bajo `/user/procesos/[id]/tareas/`) para evitar que Nuxt trate `[id].vue` como layout padre y no renderice los hijos.

---

## Componentes del gestor

Las páginas del gestor delegan en componentes de `app/components/gestor/`:

- `Dashboard.vue` — estadísticas generales
- `Procesos.vue` — CRUD completo de procesos (tabla con progreso de fases, modales crear/editar/eliminar). Al crear, llama a `POST /api/admin/procesos` que auto-genera las 4 tareas.
- `Usuarios.vue` — obsoleto (no se usa, la lógica está en la página `gestor/usuarios.vue`)

`app/components/AppFooter.vue` — footer compartido con el nombre del autor y enlace a GitHub (actualiza la URL en ese archivo).

---

## Componentes de tareas (`app/components/tareas/`)

Cada fase del proceso de onboarding tiene su propio componente. Reciben la tarea como prop y emiten `updated` tras enviar.

| Componente | Tipo | Validación gestor |
|---|---|---|
| `TareaDatosPersonales.vue` | Formulario con campos del usuario (actualiza `public.users`) | Sí |
| `TareaSubidaDni.vue` | Upload de anverso y reverso del DNI (FormData → servidor → Storage) | Sí |
| `TareaPoliticas.vue` | Lista de 6 políticas con checkboxes; auto-aprobado | No |
| `TareaFirmaContrato.vue` | Descarga del contrato + canvas de firma (base64 → servidor → Storage) | Sí |

---

## API del servidor

**Patrón de autenticación en todos los endpoints:**
```ts
const client = await serverSupabaseClient(event)   // siempre await — es async en v2
const { data: { user } } = await client.auth.getUser()
if (!user?.id) throw createError({ statusCode: 401 })
```
**No usar `serverSupabaseUser`** — en `@nuxtjs/supabase` v2.0.6 devuelve un objeto con `id: undefined` cuando no puede leer la sesión, lo que causa queries rotas (`user_id=eq.undefined`).

### Rutas admin (`/api/admin/*`) — requieren `user_metadata.rol === 'gestor'`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/admin/me` | Perfil del gestor desde tabla `users` |
| GET | `/api/admin/users` | Listar todos los usuarios |
| POST | `/api/admin/users` | Crear usuario (auth + tabla `users`; rollback si falla la DB) |
| PATCH | `/api/admin/users/[id]` | Editar usuario — actualiza `public.users` Y `auth.users.user_metadata` |
| DELETE | `/api/admin/users/[id]` | Eliminar usuario de DB y auth |
| GET | `/api/admin/procesos` | Listar todos los procesos |
| POST | `/api/admin/procesos` | Crear proceso + 4 tareas por defecto |
| GET | `/api/admin/procesos/[id]` | Detalle del proceso con tareas y URLs firmadas de archivos |
| GET | `/api/admin/revisiones` | Tareas en `pendiente_revision` con info de usuario |
| PATCH | `/api/admin/tareas/[id]/revisar` | Aprobar o rechazar tarea (`{ accion: 'aprobar' | 'rechazar' }`) |
| GET | `/api/admin/tareas/[id]/archivos` | URLs firmadas (1h) de los archivos de una tarea |

### Rutas usuario (`/api/user/*`) — requieren usuario autenticado

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/user/procesos` | Procesos asignados al usuario actual |
| GET | `/api/user/procesos/[id]` | Detalle del proceso con tareas (verifica `user_id`) |
| GET | `/api/user/tareas/[id]` | Detalle de tarea con URLs firmadas de archivos |
| POST | `/api/user/tareas/[id]/enviar` | Enviar fase: datos personales, políticas o firma (JSON) |
| POST | `/api/user/tareas/[id]/subir-archivos` | Subir imágenes del DNI (multipart/form-data) |

---

## Esquema de base de datos

**`users`** — espeja los usuarios de auth
`id`, `email`, `name`, `surname`, `dni`, `puesto`, `rol`, `fecha_nacimiento`, `domicilio`

**`procesos`** — procesos de onboarding
`id`, `titulo`, `descripcion`, `status`, `user_id`, `created_at`, `completed_at`, `contrato_path`

**`tareas`** — fases del proceso
`id`, `proceso_id`, `descripcion`, `tipo`, `status`, `completed_at`, `archivo_dni_anverso`, `archivo_dni_reverso`, `archivo_firma`

**Tipos de tarea:** `datos_personales` | `subida_dni` | `politicas` | `firma_contrato`

**Estados de tarea:** `pendiente` → `pendiente_revision` → `aprobado` / `rechazado`
- `politicas` se auto-aprueba sin revisión del gestor
- El proceso pasa a `completado` automáticamente cuando las 4 tareas son `aprobado`

**Estados de proceso:** `pendiente` | `en_progreso` | `completado` | `cancelado`

---

## Supabase Storage

Bucket `onboarding-docs` (privado). Todas las subidas van por el servidor usando `serverSupabaseServiceRole` (sin políticas de storage necesarias). Rutas de archivos:

```
{userId}/{tareaId}/anverso.{ext}     # DNI anverso
{userId}/{tareaId}/reverso.{ext}     # DNI reverso
{userId}/{tareaId}/firma.png         # Firma del contrato
```

Para el contrato descargable: subir el PDF al bucket y actualizar `procesos.contrato_path` con la ruta.

Los gestores acceden a los archivos mediante URLs firmadas (1 hora de validez) generadas server-side.

---

## Convenciones de UI

- Librería: Nuxt UI v4 (`UCard`, `UTable`, `UModal`, `UButton`, `UBadge`, `UDashboardGroup`, etc.)
- Iconos: `i-lucide-*` (Lucide) y `i-simple-icons-*`
- Tema: primary=`green`, neutral=`slate` (en `app/app.config.ts`)
- Modo oscuro con `UColorModeButton`
- **Sin spinners de carga en las páginas** — se eliminaron por diseño; los `useFetch` con `await` en `<script setup>` resuelven antes del render
- La barra de progreso de navegación de Nuxt está desactivada con `<NuxtLoadingIndicator color="transparent" :height="0" />` en `app.vue`
- ESLint estilístico: `commaDangle: 'never'`, `braceStyle: '1tbs'`

---

## Variables de entorno

```env
SUPABASE_URL=...
SUPABASE_KEY=...                    # clave pública (anon)
NUXT_SUPABASE_SECRET_KEY=...        # service role key (renombrada de SUPABASE_SERVICE_KEY)
```

Los tipos TypeScript del esquema están en `app/types/database.types.ts` (regenerar con el MCP de Supabase cuando cambie el esquema).

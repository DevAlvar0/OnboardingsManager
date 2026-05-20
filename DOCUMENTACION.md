# Documentación técnica — Gestor de Onboarding

Aplicación web para la gestión del proceso de incorporación (onboarding) de empleados en una empresa. Permite a un gestor crear procesos personalizados para cada nuevo empleado, y a los empleados completar las fases del onboarding (datos personales, subida de DNI, aceptación de políticas y firma del contrato).

---

## 1. Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | [Nuxt](https://nuxt.com) | 4 |
| Librería UI | [Nuxt UI](https://ui.nuxt.com) | v4 |
| Estilos | [Tailwind CSS](https://tailwindcss.com) | v4 |
| Backend / BBDD | [Supabase](https://supabase.com) (PostgreSQL + Auth + Storage) | — |
| Integración Supabase | `@nuxtjs/supabase` | v2 |
| Lenguaje | TypeScript | — |
| Gestor de paquetes | pnpm | — |

### Comandos principales

```bash
pnpm dev          # Servidor de desarrollo
pnpm build        # Build de producción
pnpm preview      # Vista previa de la build
pnpm lint         # ESLint
pnpm typecheck    # Comprobación de tipos con vue-tsc
```

### Variables de entorno

```env
SUPABASE_URL=...                    # URL del proyecto Supabase
SUPABASE_KEY=...                    # Clave pública (anon)
NUXT_SUPABASE_SECRET_KEY=...        # Service role key (operaciones server-side)
```

---

## 2. Arquitectura general

La aplicación sigue una arquitectura **fullstack basada en Nuxt** con dos capas claras:

- **Frontend** (`app/`) — páginas, layouts y componentes Vue con SSR/SPA híbrido.
- **Backend** (`server/api/`) — endpoints REST protegidos que se ejecutan en Nitro (el servidor de Nuxt).

Toda la persistencia (datos + autenticación + archivos) está delegada en Supabase. El servidor de Nuxt actúa como intermediario seguro entre el cliente y Supabase, permitiendo operaciones privilegiadas (con `service_role`) sin exponer credenciales al navegador.

```
┌─────────────┐      ┌────────────────┐      ┌──────────────────┐
│   Cliente   │ ───► │ Servidor Nuxt  │ ───► │     Supabase     │
│  (Vue/SSR)  │ ◄─── │  (server/api)  │ ◄─── │ Auth · DB · Storage│
└─────────────┘      └────────────────┘      └──────────────────┘
```

---

## 3. Modelo de datos

Tres tablas principales en PostgreSQL (Supabase):

### `users`
Espeja los usuarios de `auth.users` con un campo `id` compartido para permitir joins.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid (PK) | Coincide con `auth.users.id` |
| `email` | text | |
| `name`, `surname` | text | |
| `dni`, `puesto`, `domicilio` | text | |
| `fecha_nacimiento` | date | |
| `rol` | text | `gestor` o `usuario` |

### `procesos`
Cada proceso representa un onboarding asignado a un usuario.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid (PK) | |
| `titulo`, `descripcion` | text | |
| `status` | text | `pendiente` · `en_progreso` · `completado` · `cancelado` |
| `user_id` | uuid (FK → users.id) | Usuario asignado al proceso |
| `created_at`, `completed_at` | timestamptz | |
| `contrato_path` | text | Ruta al PDF del contrato en Storage |

### `tareas`
Las cuatro fases de cada proceso. Se crean automáticamente al crear el proceso.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid (PK) | |
| `proceso_id` | uuid (FK → procesos.id) | Cascade delete |
| `tipo` | text | `datos_personales` · `subida_dni` · `politicas` · `firma_contrato` |
| `status` | text | `pendiente` · `pendiente_revision` · `aprobado` · `rechazado` |
| `descripcion` | text | |
| `completed_at` | timestamptz | |
| `archivo_dni_anverso`, `archivo_dni_reverso`, `archivo_firma` | text | Rutas en Storage |

### Estados y transiciones

```
Tarea:    pendiente ──► pendiente_revision ──► aprobado
                                          └─► rechazado ──► (vuelve a pendiente)

Proceso:  pendiente ──► en_progreso ──► completado
                                    └─► cancelado
```

El proceso se marca como `completado` automáticamente cuando las **4 tareas** están en estado `aprobado`.

Los tipos TypeScript del esquema están en `app/types/database.types.ts` (regenerables desde el MCP de Supabase).

---

## 4. Autenticación y autorización

### Mecanismo

Supabase Auth gestiona el login mediante email/contraseña. La sesión se almacena en cookies HTTP-only, leídas por `@nuxtjs/supabase` tanto en cliente como en servidor.

El rol del usuario (`gestor` o `usuario`) se guarda en `auth.users.user_metadata.rol` y se sincroniza con la columna `rol` de `public.users`.

### Middlewares de ruta

Dos middlewares en `app/middleware/`:

**`auth.ts`** — protege todas las páginas autenticadas:
- Llama a `supabase.auth.getUser()` (no `getSession()`, ver §11).
- Si no hay sesión → redirige a `/login`.
- En `/` redirige según rol a `/gestor` o `/user`.
- Protege rutas por rol: `/gestor/*` requiere `gestor`, `/user/*` requiere `usuario`.

**`guest.ts`** — usado en `/login`:
- Si ya hay sesión activa, redirige al panel correspondiente para que no se vea el login.

### Composable `useAuthRedirect`

Función auxiliar usada tras el login para navegar al panel correcto. Se permite usar `getSession()` aquí (en lugar de `getUser()`) porque se llama inmediatamente después del `signInWithPassword`, donde la sesión recién creada ya es de confianza.

### Patrón de autenticación en el servidor

Todos los endpoints siguen el mismo patrón:

```ts
const client = await serverSupabaseClient(event)        // siempre await
const { data: { user } } = await client.auth.getUser()  // valida el JWT
if (!user?.id) throw createError({ statusCode: 401 })

// Para operaciones privilegiadas:
const supabase = serverSupabaseServiceRole(event)
```

**No se usa `serverSupabaseUser`** porque en `@nuxtjs/supabase` v2.0.6 devuelve un objeto con `id: undefined` cuando no puede leer la sesión, provocando queries rotas.

---

## 5. Estructura del proyecto

```
TFG_Alvaro/
├── app/                            # Código de aplicación Nuxt
│   ├── app.vue                     # Raíz de la app (UApp + NuxtPage)
│   ├── app.config.ts               # Configuración Nuxt UI (colores)
│   ├── composables/
│   │   └── useAuthRedirect.ts      # Redirección post-login según rol
│   ├── layouts/
│   │   ├── gestor.vue              # Layout con sidebar para el gestor
│   │   └── user.vue                # Layout simple para el empleado
│   ├── middleware/
│   │   ├── auth.ts                 # Protección de rutas + rol
│   │   └── guest.ts                # Redirección si ya hay sesión
│   ├── pages/
│   │   ├── index.vue               # Redirige según rol
│   │   ├── login.vue               # Login con UAuthForm
│   │   ├── confirm.vue             # Callback de Supabase Auth
│   │   ├── gestor/
│   │   │   ├── index.vue           # Lista de procesos (CRUD)
│   │   │   ├── usuarios.vue        # Gestión de usuarios
│   │   │   ├── revisiones.vue      # Tareas pendientes de revisar
│   │   │   └── procesos/[id].vue   # Detalle de proceso
│   │   └── user/
│   │       ├── index.vue           # Lista de procesos del empleado
│   │       ├── procesos/[id].vue   # Fases del proceso
│   │       └── tareas/[tareaId].vue# Vista de una fase concreta
│   ├── components/
│   │   ├── AppFooter.vue
│   │   ├── AppLogo.vue
│   │   ├── gestor/
│   │   │   ├── Procesos.vue        # CRUD de procesos (modal create/edit)
│   │   │   └── Dashboard.vue       # Estadísticas
│   │   └── tareas/
│   │       ├── TareaDatosPersonales.vue
│   │       ├── TareaSubidaDni.vue
│   │       ├── TareaPoliticas.vue
│   │       └── TareaFirmaContrato.vue
│   └── types/
│       └── database.types.ts       # Tipos generados desde el esquema Supabase
│
├── server/api/                     # Endpoints REST (Nitro)
│   ├── admin/                      # Requieren rol = gestor
│   └── user/                       # Requieren autenticación
│
├── public/                         # Assets estáticos
├── nuxt.config.ts                  # Configuración de Nuxt
└── package.json
```

---

## 6. Flujo de onboarding

El proceso completo, paso a paso:

### 6.1 Creación del proceso (gestor)

1. El gestor entra en `/gestor` y pulsa **"Nuevo proceso"**.
2. Rellena título, descripción, usuario asignado y sube el **PDF del contrato**.
3. Se envía a `POST /api/admin/procesos` como `multipart/form-data`.
4. El servidor:
   - Inserta el proceso en la tabla `procesos`.
   - Crea automáticamente las **4 tareas** (una por cada tipo).
   - Sube el PDF a Storage en `{userId}/contratos/{procesoId}.pdf`.
   - Actualiza `procesos.contrato_path`.
5. Si cualquier paso falla, se hace **rollback** (cascada por FK).

### 6.2 Fases del usuario

El empleado entra en `/user` y ve sus procesos asignados. Al abrir uno, ve las 4 fases en el orden correcto:

**Fase 1 — Datos personales** (`TareaDatosPersonales.vue`)
- El formulario se pre-rellena con los datos que tenga en `public.users`.
- Al enviar, actualiza `public.users` y marca la tarea como `pendiente_revision`.
- El gestor debe aprobar.

**Fase 2 — Subida del DNI** (`TareaSubidaDni.vue`)
- Dos inputs `UInput type="file"` para anverso y reverso.
- Vista previa local del archivo seleccionado con `URL.createObjectURL`.
- Envío como `multipart/form-data` a `POST /api/user/tareas/[id]/subir-archivos`.
- El servidor sube ambas imágenes a Storage y actualiza la tarea.
- Estado: `pendiente_revision`. El gestor debe aprobar.

**Fase 3 — Políticas** (`TareaPoliticas.vue`)
- 6 políticas con checkboxes. El botón de envío se habilita solo si están todas marcadas.
- Es la **única fase auto-aprobada** — no requiere revisión del gestor.
- Estado: `aprobado` directamente.

**Fase 4 — Firma del contrato** (`TareaFirmaContrato.vue`)
- Botón para descargar el PDF (URL firmada de 1h).
- Canvas HTML5 para dibujar la firma con ratón o táctil.
- `canvas.toDataURL('image/png')` exporta la firma en base64.
- El servidor decodifica, sube a Storage y marca la tarea.
- Estado: `pendiente_revision`. El gestor debe aprobar.

### 6.3 Revisión por el gestor

En `/gestor/revisiones` aparecen todas las tareas en estado `pendiente_revision`. El gestor:

1. Abre el modal de revisión y ve los datos/archivos enviados.
2. Pulsa **Aprobar** o **Rechazar**.
3. `PATCH /api/admin/tareas/[id]/revisar` cambia el estado.
4. Si todas las tareas del proceso están aprobadas, el proceso se marca como `completado`.

Si se rechaza, el usuario puede volver a enviar la tarea (los archivos se sobrescriben con `upsert: true` en Storage).

---

## 7. API del servidor

Todos los endpoints validan la autenticación con `serverSupabaseClient().auth.getUser()` y, donde corresponde, comprueban el rol o la propiedad del recurso.

### Rutas admin (`/api/admin/*`) — requieren `rol === 'gestor'`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/admin/me` | Perfil del gestor desde `public.users` |
| GET    | `/api/admin/users` | Lista todos los usuarios |
| POST   | `/api/admin/users` | Crea usuario (auth + tabla; rollback si falla DB) |
| PATCH  | `/api/admin/users/[id]` | Edita usuario (actualiza `public.users` y `auth.users.user_metadata`) |
| DELETE | `/api/admin/users/[id]` | Elimina usuario de DB y auth |
| GET    | `/api/admin/procesos` | Lista todos los procesos con usuario |
| POST   | `/api/admin/procesos` | Crea proceso + 4 tareas + sube contrato |
| GET    | `/api/admin/procesos/[id]` | Detalle del proceso con tareas y URLs firmadas |
| DELETE | `/api/admin/procesos/[id]` | Elimina proceso (cascada a tareas) |
| GET    | `/api/admin/revisiones` | Tareas en `pendiente_revision` con datos del usuario |
| PATCH  | `/api/admin/tareas/[id]/revisar` | Aprueba o rechaza tarea |
| GET    | `/api/admin/tareas/[id]/archivos` | URLs firmadas (1h) de archivos de una tarea |

### Rutas usuario (`/api/user/*`) — requieren autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | `/api/user/procesos` | Procesos asignados al usuario actual |
| GET    | `/api/user/procesos/[id]` | Detalle del proceso (verifica `user_id`) |
| GET    | `/api/user/tareas/[id]` | Detalle de tarea con URLs firmadas |
| POST   | `/api/user/tareas/[id]/enviar` | Envío de fase (JSON: datos, políticas o firma) |
| POST   | `/api/user/tareas/[id]/subir-archivos` | Subida de DNI (multipart/form-data) |

---

## 8. Frontend

### Layouts

- **`gestor.vue`** — usa `UDashboardGroup` + `UDashboardSidebar` con navegación lateral (Procesos, Usuarios, Revisiones) y header con info del usuario. El sidebar es responsive: en móvil se abre con un botón hamburguesa (`UDashboardSidebarToggle`).
- **`user.vue`** — layout más sencillo, sin sidebar, solo con header.

Ambos incluyen el componente `AppFooter` al final.

### Componentes UI

La librería usada es **Nuxt UI v4**. Componentes empleados:

`UApp`, `UCard`, `UTable`, `UModal`, `UButton`, `UBadge`, `UInput`, `USelect`, `UTextarea`, `UCheckbox`, `UFormField`, `UAlert`, `UAvatar`, `UUser`, `UTooltip`, `UDropdownMenu`, `UAuthForm`, `UColorModeButton`, `UDashboardGroup`, `UDashboardSidebar`, `UDashboardPanel`, `UDashboardSidebarToggle`, `UEmpty`, `USeparator`, `USkeleton`, `UIcon`, `ULink`.

### Iconos

`i-lucide-*` (Lucide) para la mayoría, `i-simple-icons-github` para enlaces externos.

### Tema

Definido en `app/app.config.ts`:
- Color primario: `green`
- Color neutral: `slate`
- Soporte de modo oscuro via `UColorModeButton`.

### Convenciones de estilo

- Sin spinners de carga en páginas — los `useFetch` con `await` en `<script setup>` resuelven antes del render.
- La barra de progreso de navegación se desactiva con `<NuxtLoadingIndicator color="transparent" :height="0" />`.
- ESLint estilístico: `commaDangle: 'never'`, `braceStyle: '1tbs'`.

---

## 9. Supabase Storage

Bucket único: **`onboarding-docs`** (privado).

Todas las subidas y descargas pasan por el servidor con `serverSupabaseServiceRole` (no se usan políticas de Storage en el cliente).

### Estructura de rutas

```
{userId}/contratos/{procesoId}.pdf       # Contrato PDF subido por el gestor
{userId}/{tareaId}/anverso.{ext}         # Anverso del DNI
{userId}/{tareaId}/reverso.{ext}         # Reverso del DNI
{userId}/{tareaId}/firma.png             # Firma del usuario
```

### Acceso

- Los gestores acceden vía **URLs firmadas** generadas server-side (1h de validez).
- Las URLs se devuelven en los endpoints de detalle (`GET /api/admin/procesos/[id]`, `GET /api/user/tareas/[id]`, etc.).
- El bucket es privado: sin URL firmada, los archivos no son accesibles.

---

## 10. Routing

Routing automático de Nuxt basado en `app/pages/`.

| Ruta | Layout | Acceso |
|---|---|---|
| `/login` | — | público (con `guest` middleware) |
| `/confirm` | — | callback OAuth |
| `/` | — | redirige según rol |
| `/gestor` | `gestor` | rol gestor |
| `/gestor/usuarios` | `gestor` | rol gestor |
| `/gestor/revisiones` | `gestor` | rol gestor |
| `/gestor/procesos/[id]` | `gestor` | rol gestor |
| `/user` | `user` | rol usuario |
| `/user/procesos/[id]` | `user` | rol usuario |
| `/user/tareas/[tareaId]` | `user` | rol usuario |

> **Detalle de routing anidado:** las tareas se sirven desde `/user/tareas/[tareaId]` (ruta plana) y **no** desde `/user/procesos/[id]/tareas/[tareaId]`, para evitar que Nuxt trate `[id].vue` como un layout padre y no renderice los hijos.

---

## 11. Decisiones técnicas relevantes

### `getUser()` vs `getSession()`

- **`getUser()`** valida el JWT contra los servidores de Supabase. Es **lo correcto en SSR/middleware** porque no confía en la cookie local.
- **`getSession()`** lee de la cookie sin validar. Es más rápido pero inseguro en contextos donde el token podría haber sido manipulado.

El proyecto usa `getUser()` en middlewares y endpoints del servidor. La única excepción es `useAuthRedirect.ts`, donde se usa `getSession()` justo después del `signInWithPassword` — en ese contexto la sesión recién creada es de confianza.

### `serverSupabaseClient` vs `serverSupabaseServiceRole`

- **`serverSupabaseClient`** — cliente con permisos del usuario autenticado. Se usa para validar identidad (`getUser()`).
- **`serverSupabaseServiceRole`** — cliente con permisos totales (salta RLS). Se usa para todas las operaciones de datos en el servidor.

Patrón: validar primero con el cliente del usuario, luego operar con el service role.

### Rollbacks manuales

Como las operaciones cruzan auth + DB + Storage (tres sistemas distintos), no hay transacciones globales. Se implementan **rollbacks manuales**:

- Si la inserción en `public.users` falla tras crear el auth user → `auth.admin.deleteUser`.
- Si la inserción de tareas falla tras crear el proceso → `procesos.delete` (cascada elimina tareas).
- Si la subida del contrato falla tras crear el proceso → `procesos.delete`.

### Joins manuales con Maps

En `revisiones.get.ts`, las relaciones entre tareas → procesos → usuarios se hacen con varias queries + `Map`/`Object.fromEntries`. Es más predecible que los joins de PostgREST con RLS activo y evita problemas N+1.

### FormData para uploads

Cuando un endpoint recibe archivos (creación de proceso con PDF, subida de DNI), el cliente envía `multipart/form-data` y el servidor lo parsea con `readMultipartFormData(event)`. Esto permite mezclar campos de texto con archivos en una sola petición.

### Firma en canvas → base64 → bytes

La firma del contrato se dibuja en un `<canvas>` HTML5 y se exporta con `toDataURL('image/png')`, que devuelve un data URL. Se envía como string JSON al servidor, donde se decodifica con `Buffer.from(base64, 'base64')` y se sube a Storage como un PNG binario.

### `upsert: true` en Storage

Las subidas que pueden repetirse (firma, DNI tras rechazo) usan `upsert: true` para que el rechazo no requiera limpieza previa: simplemente se sobrescribe el archivo.

### Componentes dinámicos por tipo de tarea

`/user/tareas/[tareaId].vue` usa `<component :is="...">` y un `componentMap: Record<tipo, Component>` para renderizar el formulario correcto según el tipo. Añadir un nuevo tipo de tarea solo requiere crear un componente y añadirlo al mapa.

### Reset de tamaño del canvas

El `<canvas>` se dimensiona en `onMounted` con `getBoundingClientRect()` para que los píxeles internos coincidan con su tamaño visual. Si no, las coordenadas del ratón quedan desfasadas respecto al dibujo.

### Sincronización rol auth ↔ tabla

Al editar un usuario (`PATCH /api/admin/users/[id]`), se actualizan **dos lugares**:
- `public.users.rol` (para queries).
- `auth.users.user_metadata.rol` (para que los middlewares funcionen).

Mantener ambos sincronizados es clave: el middleware lee de `user_metadata`, mientras que el resto de la app suele leer de `public.users`.

---

## 12. Seguridad

- **Autenticación validada** server-side en cada request con `getUser()`.
- **Autorización por rol** en middlewares (frontend) y en cada endpoint (backend).
- **Verificación de propiedad** en endpoints de usuario: además del rol, se comprueba que el recurso pertenezca al usuario (`.eq('user_id', user.id)`).
- **Service role oculto**: la clave privilegiada solo existe en variables de entorno del servidor; nunca llega al cliente.
- **Bucket privado**: los archivos solo son accesibles mediante URLs firmadas temporales.
- **Validación de inputs** en los endpoints (campos obligatorios, tipos de tarea, acciones permitidas).

---

## 13. Limitaciones conocidas

- No hay sistema de notificaciones (email o in-app) para avisar al usuario cuando una tarea es aprobada o rechazada.
- No se versionan los contratos: si el gestor sube un PDF erróneo, debe sobrescribirlo manualmente.
- No hay historial de cambios en las tareas (solo el estado actual).
- El comparador de tipos de archivo subido es básico (no se valida el contenido real del archivo, solo el `Content-Type` declarado).

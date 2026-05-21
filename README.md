# TFG — Gestor de Onboarding de Empleados

Aplicación web para gestionar el proceso de incorporación (onboarding) de nuevos empleados. Construida con Nuxt 4, Nuxt UI v4, Supabase y Tailwind CSS v4.

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Framework | Nuxt 4 |
| UI | Nuxt UI v4 + Tailwind CSS v4 |
| Base de datos / Auth / Storage | Supabase |
| Validación | Valibot |
| Iconos | Lucide + Simple Icons |
| Package manager | pnpm |

---

## Requisitos previos

- Node.js 20+
- pnpm 10+
- Proyecto de Supabase con las tablas y el bucket `onboarding-docs` creados

---

## Variables de entorno

Copia `.env.example` a `.env` y rellena los valores:

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<anon-public-key>
NUXT_SUPABASE_SECRET_KEY=<service-role-key>
DATABASE_URL=postgresql://...   # solo si usas migraciones locales
```

> `NUXT_SUPABASE_SECRET_KEY` es la **service role key**. Nunca la expongas en el cliente.

---

## Instalación y desarrollo

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

```bash
pnpm build        # compilar para producción
pnpm preview      # previsualizar la build
pnpm lint         # ESLint
pnpm typecheck    # comprobación de tipos con vue-tsc
```

---

## Roles de usuario

| Rol | Acceso |
|-----|--------|
| `gestor` | CRUD de usuarios, crear/asignar procesos, revisar y aprobar/rechazar tareas |
| `usuario` | Ver sus procesos, completar las fases asignadas |

El rol se guarda en `user_metadata.rol` del usuario de Supabase Auth.

---

## Flujo de onboarding

Cada proceso tiene **4 fases (tareas)** que el usuario completa en orden:

1. **Datos personales** — rellena nombre, DNI, puesto, domicilio, fecha de nacimiento
2. **Subida de DNI** — sube foto del anverso y reverso del DNI
3. **Políticas de empresa** — acepta las 6 políticas (se auto-aprueba)
4. **Firma de contrato** — descarga el contrato y firma en el canvas

Estados de tarea: `pendiente` → `pendiente_revision` → `aprobado` / `rechazado`

El proceso pasa a `completado` automáticamente cuando las 4 tareas están aprobadas.

---

## Estructura de rutas

```
/login                      público
/confirm                    callback OAuth
/

/gestor                     dashboard del gestor
/gestor/usuarios            CRUD de usuarios
/gestor/revisiones          tareas pendientes de revisión
/gestor/procesos/[id]       detalle de proceso (gestor)

/user                       dashboard del usuario
/user/procesos/[id]         detalle de proceso (usuario)
/user/tareas/[tareaId]      completar una tarea
```

---

## API del servidor

Todos los endpoints validan sesión con `supabase.auth.getUser()`.

### Admin (`/api/admin/*`) — solo rol `gestor`

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/admin/me` | Perfil del gestor |
| GET | `/api/admin/users` | Listar usuarios |
| POST | `/api/admin/users` | Crear usuario |
| PATCH | `/api/admin/users/[id]` | Editar usuario |
| DELETE | `/api/admin/users/[id]` | Eliminar usuario |
| GET | `/api/admin/procesos` | Listar procesos |
| POST | `/api/admin/procesos` | Crear proceso (auto-genera 4 tareas) |
| GET | `/api/admin/procesos/[id]` | Detalle con tareas y URLs firmadas |
| DELETE | `/api/admin/procesos/[id]` | Eliminar proceso |
| GET | `/api/admin/revisiones` | Tareas en revisión |
| PATCH | `/api/admin/tareas/[id]/revisar` | Aprobar o rechazar tarea |
| GET | `/api/admin/tareas/[id]/archivos` | URLs firmadas de archivos de una tarea |

### Usuario (`/api/user/*`)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/user/procesos` | Procesos del usuario autenticado |
| GET | `/api/user/procesos/[id]` | Detalle de proceso |
| GET | `/api/user/tareas/[id]` | Detalle de tarea con URLs firmadas |
| POST | `/api/user/tareas/[id]/enviar` | Enviar fase (JSON) |
| POST | `/api/user/tareas/[id]/subir-archivos` | Subir imágenes del DNI (multipart) |

---

## Esquema de base de datos

```sql
-- Usuarios (espeja auth.users)
users (id, email, name, surname, dni, puesto, rol, fecha_nacimiento, domicilio)

-- Procesos de onboarding
procesos (id, titulo, descripcion, status, user_id, created_at, completed_at, contrato_path)

-- Fases de cada proceso
tareas (id, proceso_id, descripcion, tipo, status, completed_at,
        archivo_dni_anverso, archivo_dni_reverso, archivo_firma)
```

**Tipos de tarea:** `datos_personales` | `subida_dni` | `politicas` | `firma_contrato`

**Storage:** bucket privado `onboarding-docs`

```
{userId}/{tareaId}/anverso.{ext}   # DNI anverso
{userId}/{tareaId}/reverso.{ext}   # DNI reverso
{userId}/{tareaId}/firma.png       # Firma del contrato
```

---

## Notas de desarrollo

- Usar siempre `getUser()`, nunca `getSession()` (inseguro en SSR).
- No usar `serverSupabaseUser` — devuelve `id: undefined` en v2.0.6; usar `serverSupabaseClient` + `getUser()`.
- Los tipos TypeScript del esquema están en `app/types/database.types.ts`. Regenerar con el MCP de Supabase si cambia el esquema.
- Las páginas del gestor delegan la lógica en componentes de `app/components/gestor/`.
- Las fases se renderizan con los componentes de `app/components/tareas/`.

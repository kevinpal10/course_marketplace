# Course Marketplace

MVP de un marketplace educativo al estilo Udemy: instructores publican cursos con lecciones, estudiantes los descubren en un catálogo público, se inscriben y dejan reseñas. La autorización se implementa casi en su totalidad con **Row Level Security (RLS)** de Postgres en lugar de una capa de autorización en la aplicación.

Fuera de alcance en esta fase: pagos/checkout, hosting propio de video (se usa URL externa por lección), certificados, quizzes, mensajería instructor-estudiante y panel de administración.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript)
- [Supabase](https://supabase.com) — Postgres, Auth (email/password) y RLS como mecanismo principal de autorización

## Empezando

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Copiar `.env.local.example` a `.env.local` y completar con los datos de tu proyecto Supabase:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=   # solo para scripts administrativos (seeds/batch), nunca en el flujo de la app
   ```

3. Aplicar las migraciones a tu proyecto Supabase (local o remoto):

   ```bash
   npx supabase start   # si trabajás con Supabase local
   npx supabase db push
   ```

4. Levantar el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abrir [http://localhost:3000](http://localhost:3000).

## Scripts

| Script          | Descripción                          |
| --------------- | ------------------------------------- |
| `npm run dev`   | Servidor de desarrollo                |
| `npm run build` | Build de producción                   |
| `npm run start` | Servidor de producción                |
| `npm run lint`  | Lint con ESLint                       |

## Modelo de datos y RLS

Seis tablas, todas con RLS habilitado (deny-by-default):

- **`profiles`** — perfil por usuario (`auth.users`), creado automáticamente al registrarse.
- **`courses`** — cursos por instructor, con `status` (`draft` / `published`). Un curso solo puede publicarse si tiene al menos una lección (enforced con un trigger).
- **`lessons`** — lecciones de un curso, ordenadas por `position`.
- **`lesson_content`** — cuerpo y `video_url` de cada lección, separado de `lessons` para poder ocultar el contenido a quien no está inscrito sin ocultar el índice de lecciones.
- **`enrollments`** — inscripción de un estudiante a un curso publicado (`UNIQUE(course_id, student_id)`).
- **`reviews`** — rating + comentario de un estudiante inscrito sobre un curso (`UNIQUE(course_id, student_id)`, vía `UPSERT`).

Reglas generales de las políticas:

- Cualquiera puede ver cursos/lecciones **publicados**; el instructor dueño siempre puede ver los suyos (publicados o no).
- Solo el instructor dueño puede crear/editar/borrar sus propios cursos y lecciones.
- `lesson_content` solo es visible para el instructor dueño o para estudiantes con una fila en `enrollments` para ese curso.
- Solo se puede reseñar un curso si existe una inscripción previa del mismo estudiante.

El detalle de las migraciones está en `supabase/migrations/`. Las pruebas de políticas (pgTAP, con JWT simulados para anónimo/estudiante/instructor/etc.) están en `supabase/tests/database/rls_policies_test.sql` y se corren con:

```bash
npx supabase start
npx supabase test db
```

## Estructura del proyecto

```
src/app/
  (auth)/login, (auth)/signup      # registro / login
  auth/callback                    # callback de sesión de Supabase Auth
  catalog/                         # catálogo público + detalle de curso + vista de lección
  instructor/courses/               # dashboard de instructor: crear/editar cursos y lecciones
  my-courses/                       # cursos en los que el estudiante está inscrito
src/lib/
  actions/                          # Server Actions (courses, lessons, enrollments, reviews)
  supabase/                         # clientes Supabase (browser, server, middleware) basados en sesión de cookies
```

Server Components y Server Actions usan siempre el cliente Supabase autenticado por sesión (`src/lib/supabase`); la `service role key` no se usa en el flujo normal de la app.

## Documentación de especificación

Las specs funcionales (comportamiento esperado por capacidad) viven en `../openspec/`:

- `openspec/changes/course-marketplace/proposal.md` — motivación y alcance
- `openspec/changes/course-marketplace/design.md` — decisiones de diseño
- `openspec/changes/course-marketplace/specs/*/spec.md` — specs de `course-catalog`, `course-authoring`, `enrollment`, `course-reviews`
- `openspec/changes/course-marketplace/tasks.md` — checklist de implementación

## Deploy

Cualquier plataforma compatible con Next.js (ej. [Vercel](https://vercel.com/new)) sirve. Configurar las mismas variables de entorno que en `.env.local` en el entorno de deploy.

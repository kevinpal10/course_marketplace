-- Contenido protegido de la leccion. Solo accesible via RLS a instructor
-- propietario o estudiante inscrito (ver enrollment spec).
create table if not exists public.lesson_content (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  body text not null default '',
  video_url text
);

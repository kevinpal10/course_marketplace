-- Metadata de leccion (titulo/orden), separada de lesson_content a proposito
-- (design.md - Decision 2) para que RLS pueda exponer el titulo publicamente
-- sin exponer el contenido protegido.
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists lessons_course_id_idx on public.lessons (course_id);

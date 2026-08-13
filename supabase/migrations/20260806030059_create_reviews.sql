-- UNIQUE(course_id, student_id) fuerza "una resena por estudiante por curso"
-- (course-reviews spec); el UPSERT desde la app implementa "reenviar actualiza".
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '',
  updated_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create index if not exists reviews_course_id_idx on public.reviews (course_id);

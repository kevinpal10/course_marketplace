-- Ownership contextual (design.md - Decision 1): no hay tabla de roles,
-- instructor_id determina quien es "instructor" de este curso.
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create index if not exists courses_instructor_id_idx on public.courses (instructor_id);
create index if not exists courses_status_idx on public.courses (status);

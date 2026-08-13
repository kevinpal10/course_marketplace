-- FKs adicionales hacia profiles (mismo valor que auth.users.id, ver
-- migracion create_profiles) para que PostgREST pueda embeber
-- `profiles!instructor_id(display_name)` / `profiles!student_id(display_name)`
-- en una sola consulta desde el cliente Supabase.
alter table public.courses
  add constraint courses_instructor_id_profiles_fkey
  foreign key (instructor_id) references public.profiles (id) on delete cascade;

alter table public.reviews
  add constraint reviews_student_id_profiles_fkey
  foreign key (student_id) references public.profiles (id) on delete cascade;

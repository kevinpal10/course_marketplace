-- Regla de negocio (course-authoring spec: "publicar exige al menos una
-- leccion") aplicada a nivel de base de datos, no solo en el cliente, para
-- que se cumpla sin importar desde donde se llame (design.md - Decision 3).
create or replace function public.enforce_course_publish_requires_lesson()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'published' and old.status is distinct from 'published' then
    if not exists (select 1 from public.lessons where course_id = new.id) then
      raise exception 'No se puede publicar un curso sin al menos una leccion'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists courses_enforce_publish_requires_lesson on public.courses;
create trigger courses_enforce_publish_requires_lesson
  before update on public.courses
  for each row execute function public.enforce_course_publish_requires_lesson();

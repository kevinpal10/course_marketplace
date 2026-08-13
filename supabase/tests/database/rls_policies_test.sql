-- Suite de pruebas de politicas RLS (tasks.md 3.7).
-- Ejecutar con: npx supabase start && npx supabase test db
-- (requiere Docker; no se ejecuto en esta sesion por falta de Docker local)
--
-- Simula distintos JWT (anonimo, estudiante no inscrito, estudiante
-- inscrito, instructor propietario, otro instructor) via
-- request.jwt.claims + `set local role`, igual que hace PostgREST/Supabase
-- en produccion, sin depender de extensiones de terceros.

begin;
create extension if not exists pgtap with schema extensions;

create schema if not exists test_helpers;

create or replace function test_helpers.create_user(p_email text)
returns uuid language plpgsql as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data, is_sso_user
  ) values (
    v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    p_email, crypt('password123', gen_salt('bf')),
    now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false
  );
  return v_id;
end;
$$;

create or replace function test_helpers.authenticate_as(p_user_id uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
  set local role authenticated;
end;
$$;

create or replace function test_helpers.clear_auth()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  reset role;
end;
$$;

select plan(11);

-- Fixtures: dos instructores, dos estudiantes
select test_helpers.create_user('instructor-a@test.com') as instructor_a \gset
select test_helpers.create_user('instructor-b@test.com') as instructor_b \gset
select test_helpers.create_user('student-enrolled@test.com') as student_enrolled \gset
select test_helpers.create_user('student-outsider@test.com') as student_outsider \gset

-- Instructor A crea un curso en borrador con una leccion
select test_helpers.authenticate_as(:'instructor_a'::uuid);

insert into public.courses (id, instructor_id, title, category, status)
values ('11111111-1111-1111-1111-111111111111', :'instructor_a'::uuid, 'Curso A', 'dev', 'draft');

insert into public.lessons (id, course_id, title, position)
values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Leccion 1', 0);

insert into public.lesson_content (lesson_id, body)
values ('22222222-2222-2222-2222-222222222222', 'Contenido protegido');

-- 1. course-catalog: curso en borrador no visible para otro usuario
select test_helpers.authenticate_as(:'instructor_b'::uuid);
select is_empty(
  $$ select 1 from public.courses where id = '11111111-1111-1111-1111-111111111111' $$,
  'curso en borrador no es visible para otro instructor'
);

-- 2. course-authoring: instructor B no puede editar el curso de instructor A
select throws_ok(
  $$ update public.courses set title = 'hackeado' where id = '11111111-1111-1111-1111-111111111111' $$,
  'instructor ajeno no puede editar un curso que no le pertenece'
);

-- Instructor A publica su curso (tiene 1 leccion -> permitido)
select test_helpers.authenticate_as(:'instructor_a'::uuid);
select lives_ok(
  $$ update public.courses set status = 'published' where id = '11111111-1111-1111-1111-111111111111' $$,
  'instructor propietario puede publicar un curso con al menos una leccion'
);

-- 3. course-authoring: publicar un curso sin lecciones falla
insert into public.courses (id, instructor_id, title, category, status)
values ('33333333-3333-3333-3333-333333333333', :'instructor_a'::uuid, 'Curso vacio', 'dev', 'draft');

select throws_ok(
  $$ update public.courses set status = 'published' where id = '33333333-3333-3333-3333-333333333333' $$,
  'no se puede publicar un curso sin al menos una leccion'
);

-- 4. course-catalog: curso publicado si es visible para cualquiera
select test_helpers.authenticate_as(:'student_outsider'::uuid);
select isnt_empty(
  $$ select 1 from public.courses where id = '11111111-1111-1111-1111-111111111111' $$,
  'curso publicado es visible para cualquier usuario autenticado'
);

-- 5. enrollment: contenido de leccion NO accesible sin inscripcion
select is_empty(
  $$ select 1 from public.lesson_content where lesson_id = '22222222-2222-2222-2222-222222222222' $$,
  'contenido de leccion oculto para estudiante no inscrito'
);

-- 6. course-reviews: resena rechazada sin inscripcion
select throws_ok(
  $$ insert into public.reviews (course_id, student_id, rating, comment)
     values ('11111111-1111-1111-1111-111111111111', current_setting('request.jwt.claims', true)::json->>'sub', 5, 'Sin inscripcion') $$,
  'estudiante no inscrito no puede publicar una resena'
);

-- Estudiante se inscribe en el curso publicado
select test_helpers.authenticate_as(:'student_enrolled'::uuid);
select lives_ok(
  $$ insert into public.enrollments (course_id, student_id)
     values ('11111111-1111-1111-1111-111111111111', :'student_enrolled'::uuid) $$,
  'estudiante puede inscribirse en un curso publicado'
);

-- 7. enrollment: inscripcion duplicada no crea una segunda fila (UNIQUE constraint)
select throws_ok(
  $$ insert into public.enrollments (course_id, student_id)
     values ('11111111-1111-1111-1111-111111111111', :'student_enrolled'::uuid) $$,
  'la restriccion UNIQUE impide una segunda inscripcion al mismo curso'
);

-- 8. enrollment: contenido de leccion accesible una vez inscrito
select isnt_empty(
  $$ select 1 from public.lesson_content where lesson_id = '22222222-2222-2222-2222-222222222222' $$,
  'contenido de leccion visible para estudiante inscrito'
);

-- 9. course-reviews: estudiante inscrito SI puede publicar resena
select lives_ok(
  $$ insert into public.reviews (course_id, student_id, rating, comment)
     values ('11111111-1111-1111-1111-111111111111', :'student_enrolled'::uuid, 5, 'Excelente curso') $$,
  'estudiante inscrito puede publicar una resena'
);

-- 10. course-reviews: otro estudiante no puede editar la resena ajena
select test_helpers.authenticate_as(:'student_outsider'::uuid);
select is_empty(
  $$ update public.reviews set comment = 'hackeado'
     where course_id = '11111111-1111-1111-1111-111111111111'
       and student_id = :'student_enrolled'::uuid
     returning 1 $$,
  'estudiante no puede editar la resena de otro estudiante'
);

select * from finish();
rollback;

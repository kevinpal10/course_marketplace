-- RLS es el unico mecanismo de autorizacion (design.md - Context). Se habilita
-- en las seis tablas antes de crear ninguna politica: deny-by-default.
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.enrollments enable row level security;
alter table public.reviews enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: nombre publico visible para todos; cada usuario administra el suyo
-- ---------------------------------------------------------------------------
create policy "profiles_select_all"
  on public.profiles for select
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- courses: publico si published, o el propio instructor (design.md - Decision 1)
-- ---------------------------------------------------------------------------
create policy "courses_select_published_or_own"
  on public.courses for select
  using (status = 'published' or instructor_id = auth.uid());

create policy "courses_insert_own"
  on public.courses for insert
  to authenticated
  with check (instructor_id = auth.uid());

create policy "courses_update_own"
  on public.courses for update
  using (instructor_id = auth.uid())
  with check (instructor_id = auth.uid());

create policy "courses_delete_own"
  on public.courses for delete
  using (instructor_id = auth.uid());

-- ---------------------------------------------------------------------------
-- lessons: titulo/orden siguen la misma visibilidad que el curso (course-catalog)
-- ---------------------------------------------------------------------------
create policy "lessons_select_published_or_own"
  on public.lessons for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = lessons.course_id
        and (c.status = 'published' or c.instructor_id = auth.uid())
    )
  );

create policy "lessons_write_own_course"
  on public.lessons for all
  using (
    exists (
      select 1 from public.courses c
      where c.id = lessons.course_id and c.instructor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.courses c
      where c.id = lessons.course_id and c.instructor_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- lesson_content: solo instructor propietario o estudiante inscrito (enrollment spec)
-- ---------------------------------------------------------------------------
create policy "lesson_content_select_owner_or_enrolled"
  on public.lesson_content for select
  using (
    exists (
      select 1
      from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_content.lesson_id
        and (
          c.instructor_id = auth.uid()
          or exists (
            select 1 from public.enrollments e
            where e.course_id = c.id and e.student_id = auth.uid()
          )
        )
    )
  );

create policy "lesson_content_write_owner"
  on public.lesson_content for all
  using (
    exists (
      select 1
      from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_content.lesson_id and c.instructor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_content.lesson_id and c.instructor_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- enrollments: un estudiante se inscribe a si mismo en un curso publicado;
-- ve sus propias inscripciones; el instructor ve las inscripciones de su curso
-- ---------------------------------------------------------------------------
create policy "enrollments_insert_self_published_course"
  on public.enrollments for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.courses c
      where c.id = course_id and c.status = 'published'
    )
  );

create policy "enrollments_select_own_or_course_owner"
  on public.enrollments for select
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id and c.instructor_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- reviews: solo estudiantes inscritos publican; visibles en cursos publicados
-- ---------------------------------------------------------------------------
create policy "reviews_insert_enrolled"
  on public.reviews for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.enrollments e
      where e.course_id = reviews.course_id and e.student_id = auth.uid()
    )
  );

create policy "reviews_update_own_enrolled"
  on public.reviews for update
  using (student_id = auth.uid())
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.enrollments e
      where e.course_id = reviews.course_id and e.student_id = auth.uid()
    )
  );

create policy "reviews_select_published_course"
  on public.reviews for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = reviews.course_id and c.status = 'published'
    )
  );

create policy "reviews_select_own"
  on public.reviews for select
  using (student_id = auth.uid());

create policy "reviews_delete_own"
  on public.reviews for delete
  using (student_id = auth.uid());

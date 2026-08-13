import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCourseDetail } from "@/lib/courses";
import { CATEGORIES } from "@/lib/categories";
import { updateCourse, deleteCourse, setCourseStatus } from "@/lib/actions/courses";
import { addLesson, deleteLesson, moveLesson } from "@/lib/actions/lessons";

export default async function ManageCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { courseId } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/instructor/courses/${courseId}`);

  const detail = await getCourseDetail(supabase, courseId);
  // RLS solo deja ver cursos en borrador a su propio instructor, asi que si
  // no aparece aqui es que no existe o no le pertenece a este usuario.
  if (!detail || detail.course.instructor_id !== user.id) notFound();
  const { course, lessons } = detail;

  return (
    <main>
      <p>
        <Link href="/instructor/courses">← Mis cursos</Link>
      </p>
      {error && <p role="alert">{error}</p>}

      <h1>{course.title}</h1>
      <p>Estado: {course.status === "published" ? "Publicado" : "Borrador"}</p>

      {course.status === "draft" ? (
        <form action={setCourseStatus.bind(null, course.id, "published")}>
          <button type="submit">Publicar curso</button>
        </form>
      ) : (
        <form action={setCourseStatus.bind(null, course.id, "draft")}>
          <button type="submit">Despublicar curso</button>
        </form>
      )}

      <h2>Detalles</h2>
      <form action={updateCourse.bind(null, course.id)}>
        <label>
          Título
          <input name="title" type="text" defaultValue={course.title} required />
        </label>
        <label>
          Descripción
          <textarea name="description" defaultValue={course.description} />
        </label>
        <label>
          Categoría
          <select name="category" defaultValue={course.category} required>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Guardar cambios</button>
      </form>

      <form action={deleteCourse.bind(null, course.id)}>
        <button type="submit">Eliminar curso</button>
      </form>

      <h2>Lecciones</h2>
      <ol>
        {lessons.map((lesson, i) => (
          <li key={lesson.id}>
            <Link href={`/instructor/courses/${course.id}/lessons/${lesson.id}`}>
              {lesson.title}
            </Link>
            <form action={moveLesson.bind(null, course.id, lesson.id, "up")} style={{ display: "inline" }}>
              <button type="submit" disabled={i === 0}>↑</button>
            </form>
            <form action={moveLesson.bind(null, course.id, lesson.id, "down")} style={{ display: "inline" }}>
              <button type="submit" disabled={i === lessons.length - 1}>↓</button>
            </form>
            <form action={deleteLesson.bind(null, course.id, lesson.id)} style={{ display: "inline" }}>
              <button type="submit">Eliminar</button>
            </form>
          </li>
        ))}
      </ol>

      <h3>Agregar lección</h3>
      <form action={addLesson.bind(null, course.id)}>
        <label>
          Título
          <input name="title" type="text" required />
        </label>
        <label>
          Contenido
          <textarea name="body" />
        </label>
        <label>
          URL de video (opcional)
          <input name="video_url" type="url" />
        </label>
        <button type="submit">Agregar lección</button>
      </form>
    </main>
  );
}

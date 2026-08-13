import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLessonWithContent } from "@/lib/courses";
import { updateLesson } from "@/lib/actions/lessons";

export default async function EditLessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/instructor/courses/${courseId}/lessons/${lessonId}`);

  const lesson = await getLessonWithContent(supabase, lessonId);
  // RLS solo expone lesson_content al instructor propietario o a un inscrito;
  // si esta pagina de edicion no ve el contenido, quien la abre no es el dueño.
  if (!lesson || lesson.course_id !== courseId || !lesson.lesson_content) notFound();

  return (
    <main>
      <p>
        <Link href={`/instructor/courses/${courseId}`}>← Volver al curso</Link>
      </p>
      <h1>Editar lección</h1>
      <form action={updateLesson.bind(null, courseId, lessonId)}>
        <label>
          Título
          <input name="title" type="text" defaultValue={lesson.title} required />
        </label>
        <label>
          Contenido
          <textarea name="body" defaultValue={lesson.lesson_content.body} />
        </label>
        <label>
          URL de video (opcional)
          <input name="video_url" type="url" defaultValue={lesson.lesson_content.video_url ?? ""} />
        </label>
        <button type="submit">Guardar</button>
      </form>
    </main>
  );
}

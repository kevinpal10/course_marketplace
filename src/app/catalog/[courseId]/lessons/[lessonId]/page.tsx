import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLessonWithContent } from "@/lib/courses";

export default async function LessonContentPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/catalog/${courseId}/lessons/${lessonId}`);

  const lesson = await getLessonWithContent(supabase, lessonId);
  if (!lesson || lesson.course_id !== courseId) notFound();

  return (
    <main>
      <p>
        <Link href={`/catalog/${courseId}`}>← Volver al curso</Link>
      </p>
      <h1>{lesson.title}</h1>

      {lesson.lesson_content ? (
        <>
          <p>{lesson.lesson_content.body}</p>
          {lesson.lesson_content.video_url && (
            <p>
              <a href={lesson.lesson_content.video_url} target="_blank" rel="noreferrer">
                Ver video
              </a>
            </p>
          )}
        </>
      ) : (
        // RLS oculta lesson_content: el usuario no esta inscrito ni es el
        // instructor propietario (enrollment spec).
        <p>Acceso restringido: inscríbete en el curso para ver esta lección.</p>
      )}
    </main>
  );
}

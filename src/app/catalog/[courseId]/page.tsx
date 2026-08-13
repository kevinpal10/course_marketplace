import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCourseDetail, getEnrollment } from "@/lib/courses";
import { categoryLabel } from "@/lib/categories";
import { enroll } from "@/lib/actions/enrollments";
import { submitReview, deleteReview } from "@/lib/actions/reviews";

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { courseId } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  const detail = await getCourseDetail(supabase, courseId);
  // RLS ya oculta cursos en borrador a quien no es el instructor propietario,
  // asi que "no encontrado" cubre tanto id invalido como curso ajeno no publicado.
  if (!detail) notFound();
  const { course, lessons, reviews } = detail;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isOwner = user?.id === course.instructor_id;
  const enrollment = user && !isOwner ? await getEnrollment(supabase, courseId, user.id) : null;
  const isEnrolled = Boolean(enrollment);
  const myReview = user ? reviews.find((r) => r.student_id === user.id) : undefined;
  const rating = course.rating;

  return (
    <main>
      {course.status === "draft" && isOwner && <p>Este curso está en borrador (solo tú lo ves).</p>}
      {error && <p role="alert">{error}</p>}

      <h1>{course.title}</h1>
      <p>{course.description}</p>
      <p>
        {categoryLabel(course.category)} · Instructor: {course.instructor?.display_name}
      </p>
      <p>{rating ? `★ ${rating.average_rating} (${rating.review_count} reseñas)` : "Sin reseñas todavía"}</p>

      {isOwner && <Link href={`/instructor/courses/${course.id}`}>Gestionar curso</Link>}

      {!isOwner && !isEnrolled && course.status === "published" && (
        <form action={enroll.bind(null, course.id)}>
          <button type="submit">Inscribirme</button>
        </form>
      )}

      <h2>Lecciones</h2>
      <ol>
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            {isEnrolled || isOwner ? (
              <Link href={`/catalog/${course.id}/lessons/${lesson.id}`}>{lesson.title}</Link>
            ) : (
              lesson.title
            )}
          </li>
        ))}
      </ol>

      <h2>Reseñas</h2>
      {isEnrolled && (
        <form action={submitReview}>
          <input type="hidden" name="course_id" value={course.id} />
          <label>
            Calificación
            <select name="rating" defaultValue={myReview?.rating ?? 5} required>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Comentario
            <textarea name="comment" defaultValue={myReview?.comment} />
          </label>
          <button type="submit">{myReview ? "Actualizar reseña" : "Publicar reseña"}</button>
        </form>
      )}
      {myReview && (
        <form action={deleteReview}>
          <input type="hidden" name="course_id" value={course.id} />
          <button type="submit">Eliminar mi reseña</button>
        </form>
      )}

      <ul>
        {reviews.map((review) => (
          <li key={review.id}>
            <strong>{review.student?.display_name}</strong> — ★ {review.rating}
            <p>{review.comment}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

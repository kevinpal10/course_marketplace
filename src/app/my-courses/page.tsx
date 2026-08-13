import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStudentEnrollments } from "@/lib/courses";
import { categoryLabel } from "@/lib/categories";

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-courses");

  const enrollments = await getStudentEnrollments(supabase, user.id);

  return (
    <main>
      <h1>Mis cursos</h1>
      {enrollments.length === 0 && (
        <p>
          Todavía no estás inscrito en ningún curso. <Link href="/catalog">Explora el catálogo</Link>.
        </p>
      )}
      <ul>
        {enrollments.map((e) => (
          <li key={e.course_id}>
            {e.course ? (
              <>
                <Link href={`/catalog/${e.course.id}`}>{e.course.title}</Link>
                {" — "}
                <span>{categoryLabel(e.course.category)}</span>
              </>
            ) : (
              "Curso no disponible"
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

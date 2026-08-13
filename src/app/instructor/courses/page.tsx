import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getInstructorCourses } from "@/lib/courses";

export default async function InstructorCoursesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/instructor/courses");

  const courses = await getInstructorCourses(supabase, user.id);

  return (
    <main>
      <h1>Mis cursos como instructor</h1>
      <Link href="/instructor/courses/new">Crear curso</Link>

      {courses.length === 0 && <p>Todavía no has creado ningún curso.</p>}

      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <Link href={`/instructor/courses/${course.id}`}>{course.title}</Link>
            {" — "}
            <span>{course.status === "published" ? "Publicado" : "Borrador"}</span>
            {" — "}
            <span>{course.lessons[0]?.count ?? 0} lecciones</span>
          </li>
        ))}
      </ul>
    </main>
  );
}

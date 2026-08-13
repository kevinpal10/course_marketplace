import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getPublishedCourses } from "@/lib/courses";
import { CATEGORIES, categoryLabel } from "@/lib/categories";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;
  const supabase = await createClient();
  const courses = await getPublishedCourses(supabase, { search: q, category });

  return (
    <main>
      <h1>Catálogo de cursos</h1>

      <form>
        <input type="search" name="q" defaultValue={q} placeholder="Buscar cursos..." />
        <select name="category" defaultValue={category ?? ""}>
          <option value="">Todas las categorías</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button type="submit">Buscar</button>
      </form>

      {courses.length === 0 && <p>No se encontraron cursos.</p>}

      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <Link href={`/catalog/${course.id}`}>{course.title}</Link>
            <p>{course.description}</p>
            <span>{categoryLabel(course.category)}</span>
            {" · "}
            <span>{course.instructor?.display_name}</span>
            {" · "}
            <span>
              {course.rating
                ? `★ ${course.rating.average_rating} (${course.rating.review_count})`
                : "Sin reseñas"}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

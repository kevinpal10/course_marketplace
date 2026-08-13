import { createCourse } from "@/lib/actions/courses";
import { CATEGORIES } from "@/lib/categories";

export default async function NewCoursePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main>
      <h1>Crear curso</h1>
      {error && <p role="alert">{error}</p>}
      <form action={createCourse}>
        <label>
          Título
          <input name="title" type="text" required />
        </label>
        <label>
          Descripción
          <textarea name="description" />
        </label>
        <label>
          Categoría
          <select name="category" required>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Crear (borrador)</button>
      </form>
    </main>
  );
}

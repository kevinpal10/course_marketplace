import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
type Rating = { average_rating: number; review_count: number };

async function getRatingsMap(supabase: Client, courseIds: string[]) {
  if (courseIds.length === 0) return new Map<string, Rating>();
  const { data, error } = await supabase
    .from("course_ratings")
    .select("course_id, average_rating, review_count")
    .in("course_id", courseIds);
  if (error) throw error;
  return new Map(data.map((r) => [r.course_id, r]));
}

export async function getPublishedCourses(
  supabase: Client,
  filters: { search?: string; category?: string } = {},
) {
  let query = supabase
    .from("courses")
    .select(
      "id, title, description, category, created_at, instructor:profiles!instructor_id(display_name)",
    )
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (filters.search) {
    query = query.or(
      `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`,
    );
  }
  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  const { data, error } = await query;
  if (error) throw error;

  const ratings = await getRatingsMap(supabase, data.map((c) => c.id));
  return data.map((course) => ({ ...course, rating: ratings.get(course.id) ?? null }));
}

export async function getCourseDetail(supabase: Client, courseId: string) {
  const { data: course, error } = await supabase
    .from("courses")
    .select(
      "id, title, description, category, status, instructor_id, created_at, instructor:profiles!instructor_id(display_name)",
    )
    .eq("id", courseId)
    .maybeSingle();

  if (error) throw error;
  if (!course) return null;

  const { data: lessons, error: lessonsError } = await supabase
    .from("lessons")
    .select("id, title, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });
  if (lessonsError) throw lessonsError;

  const { data: reviews, error: reviewsError } = await supabase
    .from("reviews")
    .select(
      "id, rating, comment, updated_at, student_id, student:profiles!student_id(display_name)",
    )
    .eq("course_id", courseId)
    .order("updated_at", { ascending: false });
  if (reviewsError) throw reviewsError;

  const ratings = await getRatingsMap(supabase, [courseId]);

  return {
    course: { ...course, rating: ratings.get(courseId) ?? null },
    lessons: lessons ?? [],
    reviews: reviews ?? [],
  };
}

export async function getInstructorCourses(supabase: Client, instructorId: string) {
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, status, category, created_at, lessons(count)")
    .eq("instructor_id", instructorId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getStudentEnrollments(supabase: Client, studentId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id, created_at, course:courses(id, title, category, status)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getLessonWithContent(supabase: Client, lessonId: string) {
  const { data, error } = await supabase
    .from("lessons")
    .select("id, course_id, title, position, lesson_content(body, video_url)")
    .eq("id", lessonId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getEnrollment(
  supabase: Client,
  courseId: string,
  studentId: string,
) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("id")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user: user! };
}

export async function createCourse(formData: FormData) {
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("courses")
    .insert({
      instructor_id: user.id,
      title: String(formData.get("title")),
      description: String(formData.get("description") ?? ""),
      category: String(formData.get("category")),
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/instructor/courses/new?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/instructor/courses");
  redirect(`/instructor/courses/${data.id}`);
}

export async function updateCourse(courseId: string, formData: FormData) {
  const { supabase } = await requireUser();

  const { error } = await supabase
    .from("courses")
    .update({
      title: String(formData.get("title")),
      description: String(formData.get("description") ?? ""),
      category: String(formData.get("category")),
    })
    .eq("id", courseId);

  if (error) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath(`/catalog/${courseId}`);
  redirect(`/instructor/courses/${courseId}`);
}

export async function deleteCourse(courseId: string) {
  const { supabase } = await requireUser();

  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/instructor/courses");
  redirect("/instructor/courses");
}

export async function setCourseStatus(
  courseId: string,
  status: "draft" | "published",
) {
  const { supabase } = await requireUser();

  const { error } = await supabase
    .from("courses")
    .update({ status })
    .eq("id", courseId);

  if (error) {
    // El trigger enforce_course_publish_requires_lesson rechaza publicar sin lecciones.
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath(`/catalog/${courseId}`);
  revalidatePath("/catalog");
  redirect(`/instructor/courses/${courseId}`);
}

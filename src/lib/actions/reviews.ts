"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function submitReview(formData: FormData) {
  const courseId = String(formData.get("course_id"));
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/catalog/${courseId}`);

  // Una fila por (course_id, student_id): reenviar actualiza en vez de
  // duplicar (course-reviews spec). RLS exige inscripcion previa.
  const { error } = await supabase
    .from("reviews")
    .upsert(
      { course_id: courseId, student_id: user!.id, rating, comment, updated_at: new Date().toISOString() },
      { onConflict: "course_id,student_id" },
    );

  if (error) {
    redirect(`/catalog/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/catalog/${courseId}`);
  redirect(`/catalog/${courseId}`);
}

export async function deleteReview(formData: FormData) {
  const courseId = String(formData.get("course_id"));
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("reviews")
    .delete()
    .eq("course_id", courseId)
    .eq("student_id", user!.id);

  if (error) {
    redirect(`/catalog/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/catalog/${courseId}`);
  redirect(`/catalog/${courseId}`);
}

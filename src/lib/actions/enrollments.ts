"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function enroll(courseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/catalog/${courseId}`);
  }

  // RLS rechaza la insercion si el curso no esta publicado; el UNIQUE(course_id,
  // student_id) hace que una segunda inscripcion sea un no-op (enrollment spec).
  const { error } = await supabase
    .from("enrollments")
    .upsert(
      { course_id: courseId, student_id: user.id },
      { onConflict: "course_id,student_id", ignoreDuplicates: true },
    );

  if (error) {
    redirect(`/catalog/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/catalog/${courseId}`);
  redirect(`/catalog/${courseId}`);
}

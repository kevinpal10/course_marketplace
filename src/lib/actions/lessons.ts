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

export async function addLesson(courseId: string, formData: FormData) {
  const { supabase } = await requireUser();

  const { count } = await supabase
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("course_id", courseId);

  const { data: lesson, error } = await supabase
    .from("lessons")
    .insert({
      course_id: courseId,
      title: String(formData.get("title")),
      position: count ?? 0,
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  const { error: contentError } = await supabase.from("lesson_content").insert({
    lesson_id: lesson.id,
    body: String(formData.get("body") ?? ""),
    video_url: String(formData.get("video_url") ?? "") || null,
  });

  if (contentError) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(contentError.message)}`);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  redirect(`/instructor/courses/${courseId}`);
}

export async function updateLesson(
  courseId: string,
  lessonId: string,
  formData: FormData,
) {
  const { supabase } = await requireUser();

  const { error: titleError } = await supabase
    .from("lessons")
    .update({ title: String(formData.get("title")) })
    .eq("id", lessonId);
  if (titleError) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(titleError.message)}`);
  }

  const { error: contentError } = await supabase
    .from("lesson_content")
    .upsert({
      lesson_id: lessonId,
      body: String(formData.get("body") ?? ""),
      video_url: String(formData.get("video_url") ?? "") || null,
    });
  if (contentError) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(contentError.message)}`);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  redirect(`/instructor/courses/${courseId}`);
}

export async function deleteLesson(courseId: string, lessonId: string) {
  const { supabase } = await requireUser();

  const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
  if (error) {
    redirect(`/instructor/courses/${courseId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/instructor/courses/${courseId}`);
  redirect(`/instructor/courses/${courseId}`);
}

export async function moveLesson(
  courseId: string,
  lessonId: string,
  direction: "up" | "down",
) {
  const { supabase } = await requireUser();

  const { data: lessons, error } = await supabase
    .from("lessons")
    .select("id, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });
  if (error || !lessons) {
    redirect(`/instructor/courses/${courseId}`);
  }

  const index = lessons.findIndex((l) => l.id === lessonId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapWith < 0 || swapWith >= lessons.length) {
    redirect(`/instructor/courses/${courseId}`);
  }

  const a = lessons[index];
  const b = lessons[swapWith];
  await supabase.from("lessons").update({ position: b.position }).eq("id", a.id);
  await supabase.from("lessons").update({ position: a.position }).eq("id", b.id);

  revalidatePath(`/instructor/courses/${courseId}`);
  redirect(`/instructor/courses/${courseId}`);
}

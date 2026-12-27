"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formString } from "@/lib/form-data";
import { generateUniqueSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { courseSchema, parseCurriculumLines } from "@/lib/validations/studies";

function revalidateCourses() {
  revalidatePath("/admin/cursos");
  revalidatePath("/cursos");
  revalidatePath("/inicio/cursos");
}

export async function saveCourseAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("courses", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = courseSchema.safeParse({
      id: rawId,
      name: formString(formData, "name"),
      slug: formString(formData, "slug"),
      degree_type: formString(formData, "degree_type"),
      semesters: formString(formData, "semesters"),
      area: formString(formData, "area"),
      icon: formString(formData, "icon"),
      summary: formString(formData, "summary"),
      objective: formString(formData, "objective"),
      example_project: formString(formData, "example_project"),
      work_areas: formString(formData, "work_areas"),
      strengths: formString(formData, "strengths"),
      display_order: formString(formData, "display_order"),
      curriculum: formString(formData, "curriculum"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const curriculum = parseCurriculumLines(input.curriculum);
    const payload = {
      name: input.name,
      degree_type: input.degree_type,
      semesters: input.semesters,
      area: input.area,
      icon: input.icon,
      summary: input.summary,
      objective: input.objective,
      example_project: input.example_project,
      work_areas: input.work_areas,
      strengths: input.strengths,
      display_order: input.display_order,
    };

    let courseId: string;

    if (input.id) {
      const { data: existing, error: fetchError } = await supabase
        .from("courses")
        .select("id, slug")
        .eq("id", input.id)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Curso não encontrado ou sem permissão para editar.");

      const slug = input.slug && input.slug !== existing.slug ? input.slug : existing.slug;
      const { data, error } = await supabase
        .from("courses")
        .update({ ...payload, slug })
        .eq("id", input.id)
        .select("id");
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data || data.length === 0) return fail("Curso não encontrado ou sem permissão para editar.");
      courseId = input.id;
    } else {
      let slug: string;
      if (input.slug) {
        slug = input.slug;
      } else {
        try {
          slug = await generateUniqueSlug("courses", input.name);
        } catch {
          return fail("Não foi possível salvar o curso agora. Tente novamente.");
        }
      }

      const { data, error } = await supabase
        .from("courses")
        .insert({ ...payload, slug, created_by: profile.id })
        .select("id")
        .single();
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data) return fail("Não foi possível cadastrar o curso.");
      courseId = data.id;
    }

    // Sincroniza a grade curricular (tabela filha, 1FN) com service_role após
    // validar a permissão do módulo, permitindo editar a grade com update.
    try {
      const admin = createAdminClient();
      const { error: deleteError } = await admin
        .from("course_curriculum_items")
        .delete()
        .eq("course_id", courseId);
      if (deleteError) throw deleteError;
      if (curriculum.length > 0) {
        const { error: insertError } = await admin.from("course_curriculum_items").insert(
          curriculum.map((name, index) => ({ course_id: courseId, position: index + 1, name })),
        );
        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error("[cursos] falha ao salvar grade", error instanceof Error ? error.name : "erro");
      return fail("O curso foi salvo, mas não foi possível salvar a grade curricular. Edite e tente novamente.");
    }

    revalidateCourses();
    return { ok: true, message: input.id ? "Curso atualizado." : "Curso cadastrado." };
  });
}

export async function deleteCourseAction(id: string): Promise<ActionResult> {
  return runAdminAction("courses", "delete", async ({ supabase }) => {
    if (!id) return fail("Curso inválido.");
    const { data, error } = await supabase.from("courses").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Curso não encontrado ou sem permissão para excluir.");
    revalidateCourses();
    return { ok: true, message: "Curso excluído." };
  });
}

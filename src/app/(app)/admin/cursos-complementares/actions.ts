"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formBool, formString } from "@/lib/form-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseCommaList } from "@/lib/validations/common";
import { complementaryCourseSchema } from "@/lib/validations/studies";

function revalidateComplementary() {
  revalidatePath("/admin/cursos-complementares");
  revalidatePath("/cursos-complementares");
  revalidatePath("/inicio/cursos-complementares");
}

export async function saveComplementaryCourseAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction(
    "complementary_courses",
    rawId ? "update" : "create",
    async ({ profile, supabase }) => {
      const parsed = complementaryCourseSchema.safeParse({
        id: rawId,
        title: formString(formData, "title"),
        platform: formString(formData, "platform"),
        category: formString(formData, "category"),
        description: formString(formData, "description"),
        level: formString(formData, "level"),
        duration_label: formString(formData, "duration_label"),
        access_type: formString(formData, "access_type"),
        language: formString(formData, "language"),
        url: formString(formData, "url"),
        is_active: formBool(formData, "is_active"),
        tags: formString(formData, "tags"),
      });
      if (!parsed.success) return zodResult(parsed.error);

      const { id, tags: rawTags, ...fields } = parsed.data;
      const tags = parseCommaList(rawTags, 12);
      const payload = {
        title: fields.title,
        platform: fields.platform,
        category: fields.category,
        description: fields.description,
        level: fields.level,
        duration_label: fields.duration_label,
        access_type: fields.access_type,
        language: fields.language,
        url: fields.url,
        is_active: fields.is_active,
      };

      let courseId: string;
      if (id) {
        const { data, error } = await supabase
          .from("complementary_courses")
          .update(payload)
          .eq("id", id)
          .select("id");
        if (error) return mapDatabaseError(error, { field: "url" });
        if (!data || data.length === 0) return fail("Curso complementar não encontrado ou sem permissão para editar.");
        courseId = id;
      } else {
        const { data, error } = await supabase
          .from("complementary_courses")
          .insert({ ...payload, created_by: profile.id })
          .select("id")
          .single();
        if (error) return mapDatabaseError(error, { field: "url" });
        if (!data) return fail("Não foi possível cadastrar o curso complementar.");
        courseId = data.id;
      }

      // Sincroniza tags (tabela filha 1FN) com service_role após validar permissão.
      try {
        const admin = createAdminClient();
        const { error: deleteError } = await admin
          .from("complementary_course_tags")
          .delete()
          .eq("complementary_course_id", courseId);
        if (deleteError) throw deleteError;
        if (tags.length > 0) {
          const { error: insertError } = await admin
            .from("complementary_course_tags")
            .insert(tags.map((tag) => ({ complementary_course_id: courseId, tag })));
          if (insertError) throw insertError;
        }
      } catch (error) {
        console.error("[cursos-complementares] falha ao salvar tags", error instanceof Error ? error.name : "erro");
        return fail("O curso foi salvo, mas não foi possível atualizar as tags. Edite e tente novamente.");
      }

      revalidateComplementary();
      return { ok: true, message: id ? "Curso complementar atualizado." : "Curso complementar cadastrado." };
    },
  );
}

export async function deleteComplementaryCourseAction(id: string): Promise<ActionResult> {
  return runAdminAction("complementary_courses", "delete", async ({ supabase }) => {
    if (!id) return fail("Curso complementar inválido.");
    const { data, error } = await supabase.from("complementary_courses").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Curso complementar não encontrado ou sem permissão para excluir.");
    revalidateComplementary();
    return { ok: true, message: "Curso complementar excluído." };
  });
}

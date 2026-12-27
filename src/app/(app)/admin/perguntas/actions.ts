"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction, runSuperAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog } from "@/lib/audit";
import { formBool, formString } from "@/lib/form-data";
import { generateUniqueSlug } from "@/lib/slug";
import { questionAdminSchema, questionCategorySchema } from "@/lib/validations/community";

function revalidateQuestions() {
  revalidatePath("/admin/perguntas");
  revalidatePath("/inicio/duvidas");
  revalidatePath("/duvidas");
  revalidatePath("/inicio");
}

export async function saveQuestionAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("questions", rawId ? "update" : "create", async ({ profile, supabase, isSuperAdmin }) => {
    const parsed = questionAdminSchema.safeParse({
      id: rawId,
      category_id: formString(formData, "category_id"),
      question: formString(formData, "question"),
      answer: formString(formData, "answer"),
      visibility: formString(formData, "visibility"),
      author_label: formString(formData, "author_label"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;

    if (!isSuperAdmin && input.visibility === "super_admin") {
      return fail("Apenas o Super Admin pode ocultar perguntas com visibilidade restrita.", "validation_error", {
        visibility: "Selecione “Interna (admins)” ou “Publicada”.",
      });
    }

    const { data: category, error: categoryError } = await supabase
      .from("question_categories")
      .select("id, is_active")
      .eq("id", input.category_id)
      .maybeSingle();
    if (categoryError) return mapDatabaseError(categoryError);
    if (!category) {
      return fail("Selecione uma categoria válida.", "validation_error", {
        category_id: "Categoria inválida ou indisponível.",
      });
    }

    const nowIso = new Date().toISOString();
    const answer = input.answer;

    if (input.id) {
      const { data: existing, error: fetchError } = await supabase
        .from("questions")
        .select("id, question, answer, category_id, author_id, author_label, visibility, answered_by, answered_at")
        .eq("id", input.id)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Pergunta não encontrada ou sem permissão para editar.");

      if (!isSuperAdmin && input.question !== existing.question) {
        return fail(
          "O administrador padrão não pode reescrever o texto original da pergunta (apenas respondê-la ou alterar sua visibilidade).",
          "validation_error",
          { question: "Somente o Super Admin pode editar o texto da pergunta." },
        );
      }

      if (!category.is_active && input.category_id !== existing.category_id) {
        return fail("Selecione uma categoria ativa.", "validation_error", {
          category_id: "Esta categoria está inativa.",
        });
      }

      let answeredBy: string | null;
      let answeredAt: string | null;
      if (answer === null) {
        answeredBy = null;
        answeredAt = null;
      } else if (answer !== existing.answer) {
        answeredBy = profile.id;
        answeredAt = nowIso;
      } else {
        answeredBy = existing.answered_by;
        answeredAt = existing.answered_at;
      }

      const payload = isSuperAdmin
        ? {
            question: input.question,
            answer,
            category_id: input.category_id,
            visibility: input.visibility,
            author_label: existing.author_id ? existing.author_label : input.author_label,
            answered_by: answeredBy,
            answered_at: answeredAt,
          }
        : {
            answer,
            category_id: input.category_id,
            visibility: input.visibility,
            answered_by: answeredBy,
            answered_at: answeredAt,
          };

      const { data, error } = await supabase
        .from("questions")
        .update(payload)
        .eq("id", input.id)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Pergunta não encontrada ou sem permissão para editar.");
    } else {
      if (!category.is_active) {
        return fail("Selecione uma categoria ativa.", "validation_error", {
          category_id: "Esta categoria está inativa.",
        });
      }

      const { error } = await supabase.from("questions").insert({
        question: input.question,
        answer,
        category_id: input.category_id,
        author_id: profile.id,
        author_label: null,
        visibility: input.visibility,
        answered_by: answer && answer.length > 0 ? profile.id : null,
        answered_at: answer && answer.length > 0 ? nowIso : null,
      });
      if (error) return mapDatabaseError(error);
    }

    revalidateQuestions();
    return {
      ok: true,
      message: input.id
        ? "Pergunta atualizada."
        : input.visibility === "public"
          ? "Pergunta publicada."
          : "Pergunta criada.",
    };
  });
}

/** Exclusão de pergunta: exclusiva do Super Admin, com auditoria. */
export async function deleteQuestionAction(id: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(id).success) return fail("Pergunta inválida.", "validation_error");

    const { data: existing, error: fetchError } = await admin
      .from("questions")
      .select("id, question, visibility")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Pergunta não encontrada ou já excluída.");

    const { error } = await admin.from("questions").delete().eq("id", id);
    if (error) return mapDatabaseError(error);

    await writeAuditLog({
      actorId: profile.id,
      action: "question.deleted",
      entity: "questions",
      entityId: id,
      changes: [
        { field: "question", oldValue: existing.question.slice(0, 300), newValue: null },
        { field: "visibility", oldValue: existing.visibility, newValue: null },
      ],
    });

    revalidateQuestions();
    return { ok: true, message: "Pergunta excluída." };
  });
}

export async function saveQuestionCategoryAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("questions", rawId ? "update" : "create", async ({ supabase }) => {
    const parsed = questionCategorySchema.safeParse({
      id: rawId,
      label: formString(formData, "label"),
      slug: formString(formData, "slug"),
      display_order: formString(formData, "display_order"),
      is_active: formBool(formData, "is_active"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const payload = {
      label: input.label,
      display_order: input.display_order,
      is_active: input.is_active,
    };

    if (input.id) {
      const { data: existing, error: fetchError } = await supabase
        .from("question_categories")
        .select("id, slug")
        .eq("id", input.id)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Categoria não encontrada ou sem permissão para editar.");

      const slug = input.slug && input.slug !== existing.slug ? input.slug : existing.slug;
      const { data, error } = await supabase
        .from("question_categories")
        .update({ ...payload, slug })
        .eq("id", input.id)
        .select("id");
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data || data.length === 0) return fail("Categoria não encontrada ou sem permissão para editar.");
    } else {
      let slug: string;
      if (input.slug) {
        slug = input.slug;
      } else {
        try {
          slug = await generateUniqueSlug("question_categories", input.label);
        } catch {
          return fail("Não foi possível salvar a categoria agora. Tente novamente.");
        }
      }
      const { error } = await supabase.from("question_categories").insert({ ...payload, slug });
      if (error) return mapDatabaseError(error, { field: "slug" });
    }

    revalidateQuestions();
    return { ok: true, message: input.id ? "Categoria atualizada." : "Categoria criada." };
  });
}

export async function deleteQuestionCategoryAction(id: string): Promise<ActionResult> {
  return runAdminAction("questions", "delete", async ({ supabase }) => {
    if (!z.uuid().safeParse(id).success) return fail("Categoria inválida.", "validation_error");

    const { data: existing, error: fetchError } = await supabase
      .from("question_categories")
      .select("id, label")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Categoria não encontrada ou sem permissão para excluir.");

    const { count, error: countError } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);
    if (countError) return mapDatabaseError(countError);
    if ((count ?? 0) > 0) {
      return fail(
        `Não é possível excluir “${existing.label}”: existem ${count} ${count === 1 ? "pergunta vinculada" : "perguntas vinculadas"}. Edite as perguntas ou desative a categoria.`,
        "fk_violation",
      );
    }

    const { data, error } = await supabase.from("question_categories").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Categoria não encontrada ou sem permissão para excluir.");

    revalidateQuestions();
    return { ok: true, message: "Categoria excluída." };
  });
}

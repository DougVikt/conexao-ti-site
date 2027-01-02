"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction, runSuperAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import { normalizeForumCategorySlug } from "@/lib/data/forum";
import { formBool, formString } from "@/lib/form-data";
import { generateUniqueSlug } from "@/lib/slug";
import {
  forumCategorySchema,
  forumReportResolveSchema,
  forumWarnSchema,
} from "@/lib/validations/forum";

function revalidateForumAdmin() {
  revalidatePath("/admin/forum", "layout");
  revalidatePath("/inicio/forum", "layout");
  revalidatePath("/admin");
}

/* ============================================================
   Denúncias
   ============================================================ */

/** Resolve ou reabre uma denúncia (módulo 'forum' + ação 'update'). */
export async function resolveForumReportAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAdminAction("forum", "update", async ({ profile, supabase }) => {
    const parsed = forumReportResolveSchema.safeParse({
      report_id: formString(formData, "report_id"),
      status: formString(formData, "status"),
    });
    if (!parsed.success) return zodResult(parsed.error);
    const input = parsed.data;

    const { data: existing, error: fetchError } = await supabase
      .from("forum_reports")
      .select("id, status, post_id")
      .eq("id", input.report_id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Denúncia não encontrada ou sem permissão para alterar.");

    const nowIso = new Date().toISOString();
    const resolved = input.status === "resolvida";
    const { data, error } = await supabase
      .from("forum_reports")
      .update({
        status: input.status,
        resolved_by: resolved ? profile.id : null,
        resolved_at: resolved ? nowIso : null,
      })
      .eq("id", existing.id)
      .select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) {
      return fail("Denúncia não encontrada ou sem permissão para alterar.");
    }

    if (existing.status !== input.status) {
      await writeAuditLog({
        actorId: profile.id,
        action: resolved ? "forum_report.resolved" : "forum_report.reopened",
        entity: "forum_reports",
        entityId: existing.id,
        changes: [{ field: "status", oldValue: existing.status, newValue: input.status }],
      });
    }

    revalidateForumAdmin();
    return {
      ok: true,
      message: resolved ? "Denúncia marcada como resolvida." : "Denúncia reaberta.",
    };
  });
}

/* ============================================================
   Advertências
   ============================================================ */

/** Aplica advertência a um membro (módulo 'forum' + ação 'update'). */
export async function createForumWarningAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAdminAction("forum", "update", async ({ profile, supabase }) => {
    const parsed = forumWarnSchema.safeParse({
      user_id: formString(formData, "user_id"),
      reason: formString(formData, "reason"),
    });
    if (!parsed.success) return zodResult(parsed.error);
    const input = parsed.data;

    const { data: warningId, error } = await supabase.rpc("forum_warn_user", {
      p_user_id: input.user_id,
      p_reason: input.reason,
    });
    if (error) return mapDatabaseError(error);
    if (!warningId) return fail("Não foi possível registrar a advertência. Tente novamente.");

    await writeAuditLog({
      actorId: profile.id,
      action: "forum_warning.created",
      entity: "forum_warnings",
      entityId: warningId,
      changes: [
        { field: "user_id", newValue: input.user_id },
        { field: "reason", newValue: input.reason },
      ],
    });

    revalidateForumAdmin();
    return { ok: true, message: "Advertência registrada." };
  });
}

/* ============================================================
   Categorias e fóruns (exclusivo do Super Admin)
   ============================================================ */

function categoryAuditChanges(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
): AuditChangeInput[] {
  const fields = [
    "name",
    "slug",
    "description",
    "rules",
    "parent_id",
    "position",
    "is_hidden",
    "is_archived",
    "staff_only",
  ] as const;
  const changes: AuditChangeInput[] = [];
  for (const field of fields) {
    const oldValue = before ? (before[field] as string | number | boolean | null) : null;
    const newValue = after[field] as string | number | boolean | null;
    if (!before || oldValue !== newValue) {
      changes.push({ field, oldValue, newValue });
    }
  }
  return changes;
}

/** Cria ou atualiza uma categoria/subfórum (exclusivo do Super Admin). */
export async function saveForumCategoryAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    const parsed = forumCategorySchema.safeParse({
      id: formString(formData, "id"),
      name: formString(formData, "name"),
      slug: formString(formData, "slug"),
      description: formString(formData, "description"),
      rules: formString(formData, "rules"),
      parent_id: formString(formData, "parent_id"),
      position: formString(formData, "position"),
      is_hidden: formBool(formData, "is_hidden"),
      is_archived: formBool(formData, "is_archived"),
      staff_only: formBool(formData, "staff_only"),
    });
    if (!parsed.success) return zodResult(parsed.error);
    const input = parsed.data;
    const categoryId = input.id ?? null;

    if (categoryId && input.parent_id === categoryId) {
      return fail("Uma categoria não pode ser subfórum de si mesma.", "validation_error", {
        parent_id: "Selecione outra categoria principal.",
      });
    }

    if (input.parent_id) {
      const { data: parent, error: parentError } = await admin
        .from("forum_categories")
        .select("id, parent_id")
        .eq("id", input.parent_id)
        .maybeSingle();
      if (parentError) return mapDatabaseError(parentError);
      if (!parent || parent.parent_id !== null) {
        return fail(
          "Categoria-pai inválida: a hierarquia do fórum tem no máximo dois níveis.",
          "validation_error",
          { parent_id: "Selecione uma categoria principal válida." },
        );
      }
    }

    const explicitSlug = (input.slug ?? "").trim();
    const baseSlug = normalizeForumCategorySlug(explicitSlug, input.name);
    let query = admin.from("forum_categories").select("id").eq("slug", baseSlug);
    if (categoryId) query = query.neq("id", categoryId);
    const { data: slugConflict, error: slugError } = await query.limit(1);
    if (slugError) return mapDatabaseError(slugError);

    let slug = baseSlug;
    if (slugConflict && slugConflict.length > 0) {
      if (explicitSlug) {
        return fail("Já existe uma categoria com este endereço (slug).", "slug_taken", {
          slug: "Este slug já está em uso.",
        });
      }
      slug = await generateUniqueSlug("forum_categories", baseSlug, categoryId ?? undefined);
    }

    let before: Record<string, unknown> | null = null;
    if (categoryId) {
      const { data: existing, error: fetchError } = await admin
        .from("forum_categories")
        .select("*")
        .eq("id", categoryId)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Categoria não encontrada ou já excluída.");
      before = existing as Record<string, unknown>;
    }

    const payload = {
      name: input.name,
      slug,
      description: input.description ?? "",
      rules: input.rules ?? "",
      parent_id: input.parent_id,
      position: input.position,
      is_hidden: input.is_hidden,
      is_archived: input.is_archived,
      staff_only: input.parent_id ? input.staff_only : false,
    };

    let savedId = categoryId;
    if (categoryId) {
      const { data, error } = await admin
        .from("forum_categories")
        .update(payload)
        .eq("id", categoryId)
        .select("id");
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data || data.length === 0) return fail("Categoria não encontrada ou já excluída.");
    } else {
      const { data, error } = await admin
        .from("forum_categories")
        .insert(payload)
        .select("id")
        .single();
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data) return fail("Não foi possível criar a categoria. Tente novamente.");
      savedId = data.id;
    }

    if (savedId) {
      await writeAuditLog({
        actorId: profile.id,
        action: categoryId ? "forum_category.updated" : "forum_category.created",
        entity: "forum_categories",
        entityId: savedId,
        changes: categoryAuditChanges(before, payload),
      });
    }

    revalidateForumAdmin();
    return {
      ok: true,
      message: categoryId ? "Categoria atualizada." : "Categoria criada.",
    };
  });
}

/** Exclui uma categoria/subfórum sem tópicos e sem subfóruns (Super Admin). */
export async function deleteForumCategoryAction(id: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(id).success) return fail("Categoria inválida.", "validation_error");

    const { data: existing, error: fetchError } = await admin
      .from("forum_categories")
      .select("id, name, slug, parent_id")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Categoria não encontrada ou já excluída.");

    const [childrenRes, topicsRes] = await Promise.all([
      admin.from("forum_categories").select("id", { count: "exact", head: true }).eq("parent_id", id),
      admin.from("forum_topics").select("id", { count: "exact", head: true }).eq("category_id", id),
    ]);
    if ((childrenRes.count ?? 0) > 0) {
      return fail("Uma categoria com subfóruns não pode ser excluída. Exclua ou mova os subfóruns primeiro.");
    }
    if ((topicsRes.count ?? 0) > 0) {
      return fail("Uma categoria com tópicos não pode ser excluída. Mova ou exclua os tópicos primeiro.");
    }

    const { data, error } = await admin.from("forum_categories").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Categoria não encontrada ou já excluída.");

    await writeAuditLog({
      actorId: profile.id,
      action: "forum_category.deleted",
      entity: "forum_categories",
      entityId: existing.id,
      changes: [
        { field: "name", oldValue: existing.name, newValue: null },
        { field: "slug", oldValue: existing.slug, newValue: null },
        { field: "parent_id", oldValue: existing.parent_id, newValue: null },
      ],
    });

    revalidateForumAdmin();
    return { ok: true, message: "Categoria excluída." };
  });
}

"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formString } from "@/lib/form-data";
import { sanitizeHtml } from "@/lib/sanitize";
import { parseSaoPauloLocalDateTime } from "@/lib/validations/common";
import { noticeSchema } from "@/lib/validations/content";

export async function saveNoticeAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("notices", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = noticeSchema.safeParse({
      id: rawId,
      title: formString(formData, "title"),
      content: formString(formData, "content"),
      expires_at: formString(formData, "expires_at"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const expiresDate = parseSaoPauloLocalDateTime(parsed.data.expires_at);
    if (!expiresDate) {
      return fail("Data de expiração inválida.", "validation_error", {
        expires_at: "Informe uma data de expiração válida.",
      });
    }
    const content = sanitizeHtml(parsed.data.content).slice(0, 20000);
    if (content.length < 5) {
      return fail("O conteúdo do aviso é inválido.", "validation_error", {
        content: "Escreva o conteúdo do aviso.",
      });
    }

    const payload = {
      title: parsed.data.title,
      content,
      expires_at: expiresDate.toISOString(),
    };

    if (parsed.data.id) {
      const { data, error } = await supabase
        .from("notices")
        .update(payload)
        .eq("id", parsed.data.id)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Aviso não encontrado ou sem permissão para editar.");
    } else {
      const { error } = await supabase.from("notices").insert({ ...payload, created_by: profile.id });
      if (error) return mapDatabaseError(error);
    }

    revalidatePath("/admin/avisos");
    revalidatePath("/inicio");
    revalidatePath("/inicio/avisos");
    revalidatePath("/(app)", "layout");
    return { ok: true, message: parsed.data.id ? "Aviso atualizado." : "Aviso publicado." };
  });
}

export async function deleteNoticeAction(id: string): Promise<ActionResult> {
  return runAdminAction("notices", "delete", async ({ supabase }) => {
    if (!id) return fail("Aviso inválido.");
    const { data, error } = await supabase.from("notices").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Aviso não encontrado ou sem permissão para excluir.");
    revalidatePath("/admin/avisos");
    revalidatePath("/inicio");
    revalidatePath("/inicio/avisos");
    revalidatePath("/(app)", "layout");
    return { ok: true, message: "Aviso excluído." };
  });
}

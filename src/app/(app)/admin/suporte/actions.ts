"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import { formString } from "@/lib/form-data";
import { sendSupportReplyEmail } from "@/lib/resend";
import { supportCategoryLabel, supportStatusLabel } from "@/lib/support";
import { createAdminClient } from "@/lib/supabase/admin";
import { supportReplySchema } from "@/lib/validations/community";
import type { SupportCategory, SupportStatus } from "@/types/database";

function revalidateSupport() {
  revalidatePath("/admin/suporte");
  revalidatePath("/admin");
  revalidatePath("/contato");
  revalidatePath("/", "layout");
}

/**
 * Resposta/atualização de status de uma mensagem de suporte.
 * Exige módulo 'support' + ação 'update'. A resposta registra o administrador
 * e a data automaticamente; o e-mail para o membro é best-effort.
 */
export async function saveSupportReplyAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAdminAction("support", "update", async ({ profile, supabase }) => {
    const parsed = supportReplySchema.safeParse({
      id: formString(formData, "id"),
      status: formString(formData, "status"),
      reply: formString(formData, "reply"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const { data: existing, error: fetchError } = await supabase
      .from("support_messages")
      .select("id, profile_id, category, status, reply, replied_by, replied_at")
      .eq("id", input.id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Mensagem não encontrada ou sem permissão para responder.");

    const nowIso = new Date().toISOString();
    const reply = input.reply;
    let repliedBy: string | null;
    let repliedAt: string | null;
    if (reply === null) {
      repliedBy = null;
      repliedAt = null;
    } else if (reply === existing.reply && existing.replied_at) {
      repliedBy = existing.replied_by ?? profile.id;
      repliedAt = existing.replied_at;
    } else {
      repliedBy = profile.id;
      repliedAt = nowIso;
    }

    const { data, error } = await supabase
      .from("support_messages")
      .update({
        status: input.status,
        reply,
        replied_by: repliedBy,
        replied_at: repliedAt,
      })
      .eq("id", input.id)
      .select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) {
      return fail("Mensagem não encontrada ou sem permissão para responder.");
    }

    const replyChanged = reply !== existing.reply;
    const changes: AuditChangeInput[] = [];
    if (existing.status !== input.status) {
      changes.push({ field: "status", oldValue: existing.status, newValue: input.status });
    }
    if (replyChanged) {
      changes.push({
        field: "reply",
        oldValue: existing.reply ? existing.reply.slice(0, 300) : null,
        newValue: reply ? reply.slice(0, 300) : null,
      });
    }
    if (changes.length > 0) {
      await writeAuditLog({
        actorId: profile.id,
        action: "support_message.updated",
        entity: "support_messages",
        entityId: existing.id,
        changes,
      });
    }

    // Avisa o membro quando há resposta nova ou quando a solicitação passa a
    // "Respondido". Falhas de e-mail nunca desfazem o salvamento.
    const shouldNotify =
      Boolean(reply) &&
      existing.profile_id !== null &&
      (replyChanged || (input.status === "respondido" && existing.status !== "respondido"));
    if (shouldNotify && existing.profile_id) {
      try {
        const admin = createAdminClient();
        const { data: authUser } = await admin.auth.admin.getUserById(existing.profile_id);
        const email = authUser.user?.email;
        if (email && reply) {
          await sendSupportReplyEmail({
            to: email,
            categoryLabel: supportCategoryLabel(existing.category),
            reply,
          });
        }
      } catch (emailError) {
        console.error(
          "[support] falha ao notificar membro",
          emailError instanceof Error ? emailError.name : "erro",
        );
      }
    }

    revalidateSupport();
    const statusLabel = supportStatusLabel(input.status);
    return {
      ok: true,
      message: replyChanged
        ? `Resposta salva e status definido como “${statusLabel}”.`
        : `Status atualizado para “${statusLabel}”.`,
    };
  });
}

/** Exclusão definitiva de mensagem de suporte (módulo 'support' + ação 'delete'). */
export async function deleteSupportMessageAction(id: string): Promise<ActionResult> {
  return runAdminAction("support", "delete", async ({ profile, supabase }) => {
    if (!z.uuid().safeParse(id).success) return fail("Mensagem inválida.", "validation_error");

    const { data: existing, error: fetchError } = await supabase
      .from("support_messages")
      .select("id, category, status")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Mensagem não encontrada ou já excluída.");

    const { data, error } = await supabase.from("support_messages").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) {
      return fail("Mensagem não encontrada ou sem permissão para excluir.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "support_message.deleted",
      entity: "support_messages",
      entityId: id,
      changes: [
        { field: "category", oldValue: existing.category as SupportCategory, newValue: null },
        { field: "status", oldValue: existing.status as SupportStatus, newValue: null },
      ],
    });

    revalidateSupport();
    return { ok: true, message: "Mensagem excluída." };
  });
}

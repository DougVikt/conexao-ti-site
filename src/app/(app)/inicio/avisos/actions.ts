"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAsActiveProfile } from "@/lib/actions/helpers";
import { createClient } from "@/lib/supabase/server";

function revalidateNotices() {
  revalidatePath("/inicio");
  revalidatePath("/inicio/avisos");
}

/** Marca um aviso como lido (inserção idempotente em notice_reads). */
export async function markNoticeReadAction(noticeId: string): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = z.uuid("Aviso inválido.").safeParse(noticeId);
    if (!parsed.success) return fail("Aviso inválido.", "validation_error");

    const supabase = await createClient();

    // Confirma que o aviso está ativo e visível ao usuário antes de registrar.
    const nowIso = new Date().toISOString();
    const { data: notice } = await supabase
      .from("notices")
      .select("id")
      .eq("id", parsed.data)
      .gt("expires_at", nowIso)
      .maybeSingle();
    if (!notice) {
      revalidateNotices();
      return fail("Este aviso não está mais ativo.", "not_found");
    }

    const { error } = await supabase.from("notice_reads").upsert(
      { notice_id: parsed.data, profile_id: profile.id },
      { onConflict: "notice_id,profile_id", ignoreDuplicates: true },
    );
    if (error && error.code !== "23505") {
      console.error("[avisos] falha ao marcar leitura", error.code ?? "unknown");
      return fail("Não foi possível registrar a leitura. Tente novamente.");
    }

    revalidateNotices();
    return { ok: true };
  });
}

/** Marca todos os avisos ativos ainda não lidos em um único insert idempotente. */
export async function markAllNoticesReadAction(): Promise<ActionResult<{ count: number }>> {
  return runAsActiveProfile<{ count: number }>(async (profile) => {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();

    const [{ data: notices }, { data: reads }] = await Promise.all([
      supabase.from("notices").select("id").gt("expires_at", nowIso),
      supabase.from("notice_reads").select("notice_id").eq("profile_id", profile.id),
    ]);
    const readIds = new Set((reads ?? []).map((row) => row.notice_id));
    const pending = (notices ?? []).filter((notice) => !readIds.has(notice.id));

    if (pending.length === 0) {
      revalidateNotices();
      return {
        ok: true,
        message: "Todos os avisos ativos já estavam marcados como lidos.",
        data: { count: 0 },
      };
    }

    const { error } = await supabase.from("notice_reads").upsert(
      pending.map((notice) => ({ notice_id: notice.id, profile_id: profile.id })),
      { onConflict: "notice_id,profile_id", ignoreDuplicates: true },
    );
    if (error && error.code !== "23505") {
      console.error("[avisos] falha ao marcar todos", error.code ?? "unknown");
      return fail("Não foi possível marcar os avisos como lidos. Tente novamente.");
    }

    revalidateNotices();
    return {
      ok: true,
      message: "Avisos marcados como lidos.",
      data: { count: pending.length },
    };
  });
}

import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Contagem de avisos ativos (não expirados) ainda não lidos pelo usuário. */
export async function getUnreadNoticesCount(profileId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();
    const [{ data: notices }, { data: reads }] = await Promise.all([
      supabase.from("notices").select("id").gt("expires_at", nowIso),
      supabase.from("notice_reads").select("notice_id").eq("profile_id", profileId),
    ]);
    if (!notices || notices.length === 0) return 0;
    const readIds = new Set((reads ?? []).map((row) => row.notice_id));
    return notices.reduce((count, notice) => (readIds.has(notice.id) ? count : count + 1), 0);
  } catch {
    return 0;
  }
}

/** Perguntas visíveis a admins aguardando resposta (visibility = 'admins' e answer nulo). */
export async function getPendingQuestionsCount(): Promise<number> {
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("visibility", "admins")
      .is("answer", null);
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** Mensagens de suporte/feedback aguardando atendimento (abertas ou em análise). */
export async function getPendingSupportCount(): Promise<number> {
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("support_messages")
      .select("id", { count: "exact", head: true })
      .in("status", ["aberto", "em_analise"]);
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** Administradores pendentes de aprovação (exclusivo do Super Admin pela RLS). */
export async function getPendingAdminsCount(): Promise<number> {
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("profile_type", "admin")
      .eq("status", "pendente");
    return count ?? 0;
  } catch {
    return 0;
  }
}

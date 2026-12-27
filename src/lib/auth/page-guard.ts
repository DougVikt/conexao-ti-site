import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "./next-path";

/**
 * Mantém o usuário na própria sessão atual (sid) quando informado, para
 * evitar redirecionar um usuário logado para uma conta diferente ao trocar
 * de contexto. Retorna true quando redirecionou.
 */
export async function isActiveSession(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: profile } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", user.id)
      .maybeSingle();
    return profile?.status === "ativo";
  } catch {
    return false;
  }
}

/**
 * Usado por `/login`: com sessão ativa, redireciona para `next` sanitizado
 * ou `/inicio`. Sem sessão ativa, apenas retorna.
 */
export async function redirectIfActiveSession(next?: string | null): Promise<void> {
  if (await isActiveSession()) {
    redirect(sanitizeNextPath(next) ?? "/inicio");
  }
}

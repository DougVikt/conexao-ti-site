import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { issueActivityCookie, signOutLocally } from "@/lib/auth/session";
import { sendAdminPendingNotificationEmail } from "@/lib/resend";
import { writeAuditLog } from "@/lib/audit";
import type { Database } from "@/types/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectTo(request: NextRequest, path: string): NextResponse {
  const url = new URL(path, request.nextUrl.origin);
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

/**
 * Destino dos links de e-mail:
 * - confirmação de cadastro: `/auth/confirm?token_hash=...&type=signup`
 *   (verifyOtp com cliente SEM persistência de sessão).
 * - redefinição de senha: `/auth/confirm?next=/redefinir-senha&code=...`
 *   (exchangeCodeForSession/verifyOtp com cliente de sessão + ct_last_activity).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const code = params.get("code");
  const next = params.get("next");

  // ----- Redefinição de senha (recuperação) -----
  if (next === "/redefinir-senha") {
    try {
      const supabase = await createClient();
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error || !data.user) return redirectTo(request, "/login?erro=confirmacao");
        try {
          await issueActivityCookie(data.user.id);
        } catch {
          await signOutLocally(supabase);
          return redirectTo(request, "/login?erro=confirmacao");
        }
        return redirectTo(request, "/redefinir-senha");
      }
      if (tokenHash && type === "recovery") {
        const { data, error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
        if (error || !data.user) return redirectTo(request, "/login?erro=confirmacao");
        try {
          await issueActivityCookie(data.user.id);
        } catch {
          await signOutLocally(supabase);
          return redirectTo(request, "/login?erro=confirmacao");
        }
        return redirectTo(request, "/redefinir-senha");
      }
    } catch (error) {
      console.error("[auth/confirm] falha na recuperação", error instanceof Error ? error.name : "erro");
    }
    return redirectTo(request, "/login?erro=confirmacao");
  }

  // ----- Confirmação de cadastro (token_hash + type=signup) -----
  if (!tokenHash || type !== "signup") {
    return redirectTo(request, "/login?erro=confirmacao");
  }

  try {
    // Cliente sem persistência: confirmar e-mail NÃO cria sessão no browser.
    const verifier = createSupabaseClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await verifier.auth.verifyOtp({ type: "signup", token_hash: tokenHash });
    if (error || !data.user) {
      return redirectTo(request, "/login?erro=confirmacao");
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, full_name, profile_type, status")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profile) {
      return redirectTo(request, "/login?erro=confirmacao");
    }

    if (profile.profile_type === "admin" && profile.status === "pendente") {
      await writeAuditLog({
        actorId: profile.id,
        action: "profile.email_confirmed",
        entity: "profiles",
        entityId: profile.id,
        changes: [{ field: "email_confirmed", oldValue: false, newValue: true }],
      });
      try {
        await sendAdminPendingNotificationEmail({
          adminName: profile.full_name,
          adminEmail: data.user.email ?? "",
        });
      } catch (emailError) {
        // A confirmação já aconteceu; a notificação é melhor esforço.
        console.error(
          "[auth/confirm] falha ao notificar super admin",
          emailError instanceof Error ? emailError.name : "erro",
        );
      }
      return redirectTo(request, "/login?aviso=aprovacao");
    }

    if (profile.status === "ativo") {
      return redirectTo(request, "/login?confirmado=1");
    }

    return redirectTo(request, "/login?erro=confirmacao");
  } catch (error) {
    console.error("[auth/confirm] falha ao confirmar", error instanceof Error ? error.name : "erro");
    return redirectTo(request, "/login?erro=confirmacao");
  }
}

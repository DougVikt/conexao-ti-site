"use server";

import { redirect } from "next/navigation";
import { fail, fieldErrorsFromIssues, type ActionResult } from "@/lib/action-result";
import { sanitizeNextPath } from "@/lib/auth/next-path";
import { issueActivityCookie, signOutLocally } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/env";
import { formString } from "@/lib/form-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { createClient } from "@/lib/supabase/server";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema } from "@/lib/validations/auth";

const RATE_LIMIT_MESSAGE = "Muitas tentativas. Aguarde alguns minutos e tente novamente.";

/* -------------------------------------------------------------------------- */
/* Login                                                                      */
/* -------------------------------------------------------------------------- */

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawEmail = formString(formData, "email").trim().toLowerCase();
  const ip = await getClientIp();

  // Rate limit por IP + e-mail (sempre antes de validar credenciais).
  const ipLimit = await checkRateLimit("login:ip", ip, 20, 900);
  const emailLimit = rawEmail
    ? await checkRateLimit("login:email", rawEmail, 6, 900)
    : { success: true, remaining: 0, retryAfterSeconds: 0 };
  if (!ipLimit.success || !emailLimit.success) {
    return fail(RATE_LIMIT_MESSAGE, "rate_limited");
  }

  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: formString(formData, "password"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Verifique os campos destacados.",
      code: "validation_error",
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    };
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (error) {
    console.error("[login] configuração indisponível", error instanceof Error ? error.name : "erro");
    return fail("Não foi possível entrar agora. Tente novamente em instantes.");
  }

  let signInResult: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>;
  try {
    signInResult = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
  } catch (error) {
    console.error("[login] erro inesperado", error instanceof Error ? error.name : "erro");
    return fail("Não foi possível entrar agora. Tente novamente em instantes.");
  }

  const { data, error } = signInResult;
  if (error || !data.user) {
    const code = (error as { code?: string } | null)?.code ?? "";
    const status = (error as { status?: number } | null)?.status ?? 0;
    const message = (error?.message ?? "").toLowerCase();
    if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
      return fail("Confirme seu e-mail para ativar sua conta. Verifique sua caixa de entrada.", "email_not_confirmed");
    }
    if (code === "over_request_rate_limit" || status === 429) {
      return fail(RATE_LIMIT_MESSAGE, "rate_limited");
    }
    // Credenciais inválidas: mensagem sempre genérica (não enumera contas).
    return fail("E-mail ou senha inválidos.", "invalid_credentials");
  }

  const user = data.user;
  const { data: profile } = await supabase
    .from("profiles")
    .select("profile_type, status")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    await signOutLocally(supabase);
    return fail("Não foi possível entrar agora. Tente novamente em instantes.");
  }

  if (profile.status === "inativo") {
    await signOutLocally(supabase);
    return fail(
      "Sua conta está inativa. Entre em contato com a administração da comunidade para reativá-la.",
      "account_inactive",
    );
  }

  if (profile.profile_type === "admin" && profile.status === "pendente") {
    await signOutLocally(supabase);
    return fail("Seu cadastro de administrador aguarda aprovação do Super Admin.", "pending_approval");
  }

  if (profile.status !== "ativo") {
    await signOutLocally(supabase);
    return fail("Confirme seu e-mail para ativar sua conta. Verifique sua caixa de entrada.", "email_not_confirmed");
  }

  try {
    await issueActivityCookie(user.id);
  } catch {
    await signOutLocally(supabase);
    return fail("Não foi possível iniciar sua sessão agora. Tente novamente em instantes.");
  }

  const next = sanitizeNextPath(formString(formData, "next"));
  redirect(next ?? "/inicio");
}

/* -------------------------------------------------------------------------- */
/* Recuperação / redefinição de senha                                         */
/* -------------------------------------------------------------------------- */

export async function requestPasswordResetAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ip = await getClientIp();
  const ipLimit = await checkRateLimit("reset:ip", ip, 8, 900);
  const parsed = forgotPasswordSchema.safeParse({ email: formString(formData, "email") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Verifique o campo destacado.",
      code: "validation_error",
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    };
  }
  const emailLimit = await checkRateLimit("reset:email", parsed.data.email, 3, 900);
  if (!ipLimit.success || !emailLimit.success) {
    return fail(RATE_LIMIT_MESSAGE, "rate_limited");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${getSiteUrl()}/auth/confirm?next=/redefinir-senha`,
    });
    if (error) {
      // Não revela existência de conta nem detalhes internos.
      console.error("[reset] falha ao solicitar redefinição", (error as { code?: string }).code ?? "unknown");
    }
  } catch (error) {
    console.error("[reset] erro inesperado", error instanceof Error ? error.name : "erro");
  }

  return {
    ok: true,
    message: "Se o e-mail existir, enviaremos um link para redefinir sua senha. Verifique sua caixa de entrada.",
  };
}

export async function resetPasswordAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: formString(formData, "password"),
    password_confirm: formString(formData, "password_confirm"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Verifique os campos destacados.",
      code: "validation_error",
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    };
  }

  const ip = await getClientIp();
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    return fail("Não foi possível alterar a senha agora. Tente novamente em instantes.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return fail(
      "Seu link de redefinição expirou ou é inválido. Solicite um novo link em \"Esqueci minha senha\".",
      "recovery_invalid",
    );
  }

  const limit = await checkRateLimit("reset:update:ip", `${ip}:${user.id}`, 6, 900);
  if (!limit.success) return fail(RATE_LIMIT_MESSAGE, "rate_limited");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message = (error.message ?? "").toLowerCase();
    if (message.includes("should be different") || message.includes("same password")) {
      return fail("A nova senha deve ser diferente da senha atual.", "same_password", {
        password: "Escolha uma senha diferente da atual.",
      });
    }
    if (message.includes("password")) {
      return fail("A senha não atende aos requisitos de segurança. Tente uma senha mais forte.", "weak_password", {
        password: "Use uma senha mais forte, com pelo menos 8 caracteres.",
      });
    }
    return fail("Não foi possível alterar a senha agora. Tente novamente em instantes.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.status === "ativo") {
    try {
      await issueActivityCookie(user.id);
    } catch {
      await signOutLocally(supabase);
      return fail("Senha alterada. Entre novamente com sua nova senha.");
    }
    redirect("/inicio");
  }

  await signOutLocally(supabase);
  redirect("/login");
}

import { NextResponse } from "next/server";
import { fail, fieldErrorsFromIssues } from "@/lib/action-result";
import { accessKeyPrefix, hashAccessKey, parseAccessKey } from "@/lib/auth/access-key";
import { getSiteUrl } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { sendSignupConfirmationEmail } from "@/lib/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { signupSchema } from "@/lib/validations/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INVALID_KEY_MESSAGE = "Código inválido ou indisponível.";
const GENERIC_ERROR_MESSAGE = "Não foi possível concluir o cadastro agora. Tente novamente em instantes.";

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function invalidKeyResponse() {
  return json(
    { ...fail(INVALID_KEY_MESSAGE, "invalid_access_key", { access_key: INVALID_KEY_MESSAGE }) },
    400,
  );
}

function isExistingEmailError(error: { code?: string | null; message?: string | null } | null): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  return (
    code === "email_exists" ||
    code === "user_already_exists" ||
    message.includes("already been registered") ||
    message.includes("already registered") ||
    message.includes("already exists")
  );
}

async function compensateDeleteUser(userId: string, reason: string) {
  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) console.error("[cadastro] compensação falhou", reason, error.code ?? "unknown");
  } catch (error) {
    console.error("[cadastro] compensação falhou", reason, error instanceof Error ? error.name : "erro");
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json(fail("Requisição inválida.", "invalid_request"), 400);
  }

  const source = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const rawEmail = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const ip = await getClientIp();

  // Rate limit por IP + e-mail + prefixo do código (antes de qualquer consulta).
  const ipLimit = await checkRateLimit("signup:ip", ip, 10, 600);
  const emailLimit = rawEmail
    ? await checkRateLimit("signup:email", rawEmail, 5, 900)
    : { success: true, remaining: 0, retryAfterSeconds: 0 };
  const parsedKeyEarly = typeof source.access_key === "string" ? parseAccessKey(source.access_key) : null;
  const prefix = parsedKeyEarly ? accessKeyPrefix(parsedKeyEarly) : "invalid";
  const keyLimit = await checkRateLimit("signup:key", prefix, 10, 600);

  if (!ipLimit.success || !emailLimit.success || !keyLimit.success) {
    return json(
      {
        ...fail("Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.", "rate_limited"),
      },
      429,
      { "Retry-After": String(Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds, keyLimit.retryAfterSeconds)) },
    );
  }

  const parsed = signupSchema.safeParse({
    full_name: source.full_name,
    email: source.email,
    password: source.password,
    password_confirm: source.password_confirm,
    access_key: source.access_key,
    accept_terms: source.accept_terms,
  });

  if (!parsed.success) {
    return json(
      {
        ok: false,
        message: "Verifique os campos destacados.",
        code: "validation_error",
        fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
      },
      400,
    );
  }

  const { full_name, email, password } = parsed.data;
  const normalizedKey = parseAccessKey(parsed.data.access_key);
  if (!normalizedKey) return invalidKeyResponse();

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    console.error("[cadastro] configuração do Supabase Admin ausente");
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  const codeHash = await hashAccessKey(normalizedKey);

  // 1) Valida a chave ANTES de verificar e-mail (evita enumeração sem chave).
  let keyRow: {
    id: string;
    group_id: string | null;
    max_uses: number | null;
    expires_at: string;
    revoked_at: string | null;
  } | null = null;
  try {
    const { data, error } = await admin
      .from("access_keys")
      .select("id, group_id, max_uses, expires_at, revoked_at")
      .eq("code_hash", codeHash)
      .maybeSingle();
    if (error || !data) return invalidKeyResponse();
    keyRow = data;
  } catch {
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  if (keyRow.revoked_at || new Date(keyRow.expires_at).getTime() <= Date.now()) {
    return invalidKeyResponse();
  }
  if (keyRow.max_uses !== null) {
    const { count, error: countError } = await admin
      .from("access_key_redemptions")
      .select("access_key_id", { count: "exact", head: true })
      .eq("access_key_id", keyRow.id);
    if (countError) return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
    if ((count ?? 0) >= keyRow.max_uses) return invalidKeyResponse();
  }

  // 2) Cria a conta no Supabase Auth via generateLink (e-mail NÃO confirmado).
  let linkData: Awaited<ReturnType<typeof admin.auth.admin.generateLink>>["data"];
  try {
    const result = await admin.auth.admin.generateLink({
      type: "signup",
      email,
      password,
      options: { data: { full_name } },
    });
    if (result.error || !result.data?.user) {
      if (isExistingEmailError(result.error)) {
        return json(
          {
            ...fail(
              'E-mail já cadastrado. Entre com sua senha ou use "Esqueci minha senha".',
              "email_already_registered",
            ),
          },
          409,
        );
      }
      console.error("[cadastro] generateLink falhou", result.error?.code ?? result.error?.name ?? "unknown");
      return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
    }
    linkData = result.data;
  } catch (error) {
    console.error("[cadastro] generateLink erro", error instanceof Error ? error.name : "erro");
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  const userId = linkData.user.id;
  const properties = linkData.properties;
  if (!properties?.hashed_token || !properties.verification_type) {
    await compensateDeleteUser(userId, "sem_token");
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  // 3) Consome a chave atomicamente (aplica grupo ou admin) via RPC.
  try {
    const { data: redeemedId, error: rpcError } = await admin.rpc("consume_access_key", {
      p_code_hash: codeHash,
      p_profile_id: userId,
    });
    if (rpcError || !redeemedId) {
      await compensateDeleteUser(userId, "rpc");
      if (rpcError?.message?.includes("invalid_or_exhausted_access_key")) {
        return invalidKeyResponse();
      }
      console.error("[cadastro] consume_access_key falhou", rpcError?.code ?? "unknown");
      return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
    }
  } catch (error) {
    await compensateDeleteUser(userId, "rpc_exception");
    console.error("[cadastro] consume_access_key erro", error instanceof Error ? error.name : "erro");
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  const isAdminKey = keyRow.group_id === null;
  let groupName: string | null = null;
  if (keyRow.group_id) {
    try {
      const { data: group } = await admin.from("groups").select("name").eq("id", keyRow.group_id).maybeSingle();
      groupName = group?.name ?? null;
    } catch {
      groupName = null;
    }
  }

  // 4) Envia o link de confirmação pelo Resend. Falha → compensação.
  const confirmationUrl = `${getSiteUrl()}/auth/confirm?token_hash=${encodeURIComponent(
    properties.hashed_token,
  )}&type=${encodeURIComponent(properties.verification_type)}`;

  try {
    await sendSignupConfirmationEmail({
      to: email,
      fullName: full_name,
      confirmationUrl,
      kind: isAdminKey ? "admin" : "user",
      groupName,
    });
  } catch (error) {
    console.error("[cadastro] envio de e-mail falhou; compensando", error instanceof Error ? error.name : "erro");
    await compensateDeleteUser(userId, "email");
    return json(fail(GENERIC_ERROR_MESSAGE, "signup_failed"), 500);
  }

  const message = isAdminKey
    ? `Cadastro de administrador recebido. Enviamos um link de confirmação para ${email}. Confirme o e-mail e aguarde a aprovação do Super Admin; o acesso ao painel será liberado após a aprovação.`
    : `Conta criada para o grupo ${groupName ?? "selecionado"}. Enviamos um link de verificação para ${email}. Confirme o e-mail para ativar sua conta e depois entre com sua senha.`;

  return json({ ok: true, kind: isAdminKey ? "admin" : "user", message }, 201);
}

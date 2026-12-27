import { NextResponse } from "next/server";
import { issueActivityCookie, requireActiveProfile, SessionError } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0, must-revalidate" };

/**
 * Heartbeat de sessão (POST): renova o cookie ct_last_activity se a sessão
 * ainda estiver válida e dentro do limite de inatividade do perfil.
 * Limite leve por sessão/IP. 204 = renovado; 401 = sessão expirada/inválida.
 */
export async function POST() {
  let profile;
  try {
    // Valida sessão + status ativo + assinatura/timeout do cookie (fail-closed).
    profile = await requireActiveProfile();
  } catch (error) {
    if (error instanceof SessionError) {
      return NextResponse.json({ ok: false, code: error.code }, { status: 401, headers: NO_STORE });
    }
    console.error("[atividade] erro inesperado", error instanceof Error ? error.name : "erro");
    return NextResponse.json({ ok: false }, { status: 500, headers: NO_STORE });
  }

  const ip = await getClientIp();
  const bySession = await checkRateLimit("heartbeat:session", profile.id, 3, 60);
  const byIp = await checkRateLimit("heartbeat:ip", ip, 40, 60);
  if (!bySession.success || !byIp.success) {
    return NextResponse.json(
      { ok: false, code: "rate_limited" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": "60" } },
    );
  }

  try {
    await issueActivityCookie(profile.id);
  } catch {
    // Segredo ausente/inválido → fail-closed.
    return NextResponse.json({ ok: false, code: "idle" }, { status: 401, headers: NO_STORE });
  }

  return new NextResponse(null, { status: 204, headers: NO_STORE });
}

export async function GET() {
  return NextResponse.json({ ok: false, message: "Método não permitido." }, { status: 405, headers: NO_STORE });
}

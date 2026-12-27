import { NextResponse, type NextRequest } from "next/server";
import { buildLoginUrl, sanitizeNextPath } from "@/lib/auth/next-path";
import { signOutLocally } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = "private, no-store, max-age=0, must-revalidate";

async function handle(request: NextRequest, nextFromBody?: unknown) {
  const queryNext = request.nextUrl.searchParams.get("next");
  const next = sanitizeNextPath(queryNext ?? (typeof nextFromBody === "string" ? nextFromBody : null));

  try {
    // Encerra somente a sessão local + limpa ct_last_activity.
    await signOutLocally();
  } catch (error) {
    console.error("[inatividade] falha ao encerrar sessão", error instanceof Error ? error.name : "erro");
  }

  const loginUrl = new URL(buildLoginUrl({ motivo: "inatividade", next }), request.nextUrl.origin);
  const response = NextResponse.redirect(loginUrl, 303);
  response.headers.set("Cache-Control", NO_STORE);
  return response;
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  let nextFromBody: unknown;
  try {
    const text = await request.text();
    if (text) {
      const body = JSON.parse(text) as { next?: unknown };
      nextFromBody = body?.next;
    }
  } catch {
    // Corpo inválido é ignorado; usa apenas a query string.
  }
  return handle(request, nextFromBody);
}

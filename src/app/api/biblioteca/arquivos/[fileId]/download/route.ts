import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createLibraryDownloadUrl, DOWNLOAD_URL_TTL_SECONDS } from "@/lib/b2";
import { buildLoginUrl } from "@/lib/auth/next-path";
import { requireActiveProfile, SessionError } from "@/lib/auth/session";
import { hasB2Config } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function backToLibrary(request: NextRequest, erro: string) {
  const url = new URL(`/inicio/biblioteca?erro=${encodeURIComponent(erro)}`, request.nextUrl.origin);
  url.hash = "biblioteca";
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function GET(request: NextRequest, context: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await context.params;

  let profile;
  try {
    profile = await requireActiveProfile();
  } catch (error) {
    if (error instanceof SessionError) {
      const loginPath = buildLoginUrl({
        motivo: error.code === "idle" ? "inatividade" : null,
        next: "/inicio/biblioteca",
      });
      const response = NextResponse.redirect(new URL(loginPath, request.nextUrl.origin), 303);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    throw error;
  }

  if (!z.uuid().safeParse(fileId).success) {
    return backToLibrary(request, "arquivo");
  }

  const rate = await checkRateLimit("library:download", profile.id, 30, 60);
  if (!rate.success) {
    return backToLibrary(request, "limite");
  }

  try {
    const supabase = await createClient();
    const { data: file } = await supabase
      .from("library_files")
      .select("id, title, original_name, b2_object_key")
      .eq("id", fileId)
      .maybeSingle();

    if (!file || !file.b2_object_key) {
      return backToLibrary(request, "arquivo");
    }
    if (!hasB2Config()) {
      return backToLibrary(request, "indisponivel");
    }

    let signedUrl: string;
    try {
      signedUrl = await createLibraryDownloadUrl({
        objectKey: file.b2_object_key,
        fileName: file.original_name || file.title,
        expiresInSeconds: DOWNLOAD_URL_TTL_SECONDS,
      });
    } catch (error) {
      console.error("[biblioteca] falha ao assinar URL", error instanceof Error ? error.name : "erro");
      return backToLibrary(request, "indisponivel");
    }

    const response = NextResponse.redirect(signedUrl, 302);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (error) {
    console.error("[biblioteca] falha no download", error instanceof Error ? error.name : "erro");
    return backToLibrary(request, "indisponivel");
  }
}

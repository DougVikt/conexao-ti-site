import { NextResponse, type NextRequest } from "next/server";
import { loadAdminPermissions } from "@/lib/auth/permissions-server";
import { canPerform } from "@/lib/auth/permissions";
import { requireActiveProfile, SessionError } from "@/lib/auth/session";
import { detectImageMime, IMAGE_UPLOAD_MAX_BYTES, processImageToWebp } from "@/lib/images";
import { checkRateLimit } from "@/lib/rate-limit";
import { uploadPublicImage, type PublicImageFolder } from "@/lib/storage";
import type { AdminModule } from "@/types/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

async function authorizeFolder(folder: PublicImageFolder): Promise<{ id: string } | null> {
  try {
    const profile = await requireActiveProfile();
    if (profile.profileType === "user") return null;
    if (profile.profileType === "super_admin") return { id: profile.id };
    const moduleKey: AdminModule = folder === "posts" ? "posts" : "team_members";
    const permissions = await loadAdminPermissions(profile.id, profile.profileType);
    if (!canPerform(profile.profileType, permissions, moduleKey, "create") && !canPerform(profile.profileType, permissions, moduleKey, "update")) {
      return null;
    }
    return { id: profile.id };
  } catch (error) {
    if (error instanceof SessionError) return null;
    throw error;
  }
}

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, message: "Requisição inválida." }, 400);
  }

  const folderValue = formData.get("folder");
  if (folderValue !== "posts" && folderValue !== "team") {
    return json({ ok: false, message: "Pasta de upload inválida." }, 400);
  }
  const folder: PublicImageFolder = folderValue;

  const actor = await authorizeFolder(folder);
  if (!actor) {
    return json({ ok: false, message: "Sessão expirada ou sem permissão para enviar imagens." }, 403);
  }

  const rate = await checkRateLimit("admin:image-upload", actor.id, 40, 60);
  if (!rate.success) {
    return json({ ok: false, message: "Muitos envios em pouco tempo. Aguarde um instante." }, 429);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return json({ ok: false, message: "Selecione uma imagem para enviar." }, 400);
  }
  if (file.size === 0) {
    return json({ ok: false, message: "O arquivo está vazio." }, 400);
  }
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return json({ ok: false, message: "A imagem deve ter no máximo 5 MB." }, 400);
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return json({ ok: false, message: "Não foi possível ler a imagem." }, 400);
  }

  const detected = detectImageMime(buffer);
  if (!detected) {
    return json({ ok: false, message: "Formato não aceito. Envie uma imagem JPG, PNG ou WebP." }, 400);
  }

  try {
    const processed = await processImageToWebp(buffer);
    if (processed.buffer.length === 0) {
      return json({ ok: false, message: "Não foi possível processar a imagem." }, 400);
    }
    const uploaded = await uploadPublicImage({
      folder,
      buffer: processed.buffer,
      contentType: "image/webp",
    });
    return json({ ok: true, url: uploaded.publicUrl });
  } catch (error) {
    console.error("[admin-upload] falha", error instanceof Error ? error.name : "erro");
    return json({ ok: false, message: "Não foi possível enviar a imagem agora. Tente novamente." }, 500);
  }
}

export async function GET() {
  return json({ ok: false, message: "Método não permitido." }, 405);
}

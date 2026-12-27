import { NextResponse, type NextRequest } from "next/server";
import {
  fileExtension,
  LIBRARY_ALLOWED_EXTENSIONS,
  LIBRARY_UPLOAD_MAX_BYTES,
  sanitizeStorageFileName,
  uploadLibraryObject,
  deleteLibraryObject,
} from "@/lib/b2";
import { authorizeAdminAction } from "@/lib/auth/permissions-server";
import { hasB2Config } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { libraryFileUploadSchema } from "@/lib/validations/studies";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  // Upload de arquivos da biblioteca exige permissão library.create (seção 6.2).
  const auth = await authorizeAdminAction("library", "create");
  if (!auth) {
    return json({ ok: false, message: "Sessão expirada ou sem permissão para enviar arquivos da biblioteca." }, 403);
  }
  const { profile, supabase } = auth;

  const rate = await checkRateLimit("admin:library-upload", profile.id, 20, 60);
  if (!rate.success) {
    return json({ ok: false, message: "Muitos envios em pouco tempo. Aguarde um instante." }, 429);
  }

  if (!hasB2Config()) {
    return json({ ok: false, message: "O armazenamento da biblioteca (Backblaze B2) não está configurado." }, 503);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, message: "Requisição inválida." }, 400);
  }

  const parsed = libraryFileUploadSchema.safeParse({
    library_item_id: formData.get("library_item_id"),
    title: formData.get("title"),
  });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Dados inválidos.";
    return json({ ok: false, message: firstIssue }, 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return json({ ok: false, message: "Selecione um arquivo para enviar." }, 400);
  }
  if (file.size === 0) {
    return json({ ok: false, message: "O arquivo está vazio." }, 400);
  }
  if (file.size > LIBRARY_UPLOAD_MAX_BYTES) {
    return json({ ok: false, message: "O arquivo deve ter no máximo 25 MB." }, 400);
  }

  const extension = fileExtension(file.name);
  if (!extension || !(LIBRARY_ALLOWED_EXTENSIONS as readonly string[]).includes(extension)) {
    return json(
      {
        ok: false,
        message: `Formato não permitido. Extensões aceitas: ${LIBRARY_ALLOWED_EXTENSIONS.join(", ")}.`,
      },
      400,
    );
  }

  const { data: item } = await supabase
    .from("library_items")
    .select("id")
    .eq("id", parsed.data.library_item_id)
    .maybeSingle();
  if (!item) {
    return json({ ok: false, message: "Item da biblioteca não encontrado." }, 404);
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return json({ ok: false, message: "Não foi possível ler o arquivo." }, 400);
  }

  const originalName = (file.name.split(/[\\/]/).pop() ?? "arquivo").slice(0, 200);
  const safeName = sanitizeStorageFileName(file.name);
  const objectKey = `library/${item.id}/${crypto.randomUUID()}-${safeName}`;
  const contentType = file.type && file.type.length > 0 ? file.type : "application/octet-stream";

  let uploaded: { fileId: string; objectKey: string };
  try {
    uploaded = await uploadLibraryObject({ key: objectKey, body: new Uint8Array(buffer), contentType });
  } catch (error) {
    console.error("[biblioteca-upload] falha no B2", error instanceof Error ? error.name : "erro");
    return json({ ok: false, message: "Não foi possível enviar o arquivo para o armazenamento agora. Tente novamente." }, 500);
  }

  const { data: existingFiles } = await supabase
    .from("library_files")
    .select("id")
    .eq("library_item_id", item.id);
  const nextOrder = (existingFiles?.length ?? 0) + 1;

  const { data: inserted, error: insertError } = await supabase
    .from("library_files")
    .insert({
      library_item_id: item.id,
      title: parsed.data.title,
      original_name: originalName,
      b2_file_id: uploaded.fileId,
      b2_object_key: uploaded.objectKey,
      mime_type: contentType,
      size_bytes: file.size,
      display_order: nextOrder,
      created_by: profile.id,
    })
    .select("id, library_item_id, title, original_name, mime_type, size_bytes, display_order")
    .single();

  if (insertError || !inserted) {
    console.error("[biblioteca-upload] falha ao salvar metadados", insertError?.code ?? "unknown");
    try {
      await deleteLibraryObject(uploaded.objectKey);
    } catch (cleanupError) {
      console.error("[biblioteca-upload] falha ao limpar objeto", cleanupError instanceof Error ? cleanupError.name : "erro");
    }
    if (insertError?.code === "42501") {
      return json({ ok: false, message: "Sem permissão para cadastrar arquivos na biblioteca." }, 403);
    }
    return json({ ok: false, message: "Não foi possível salvar o arquivo. Tente novamente." }, 500);
  }

  return json({ ok: true, file: inserted });
}

export async function GET() {
  return json({ ok: false, message: "Método não permitido." }, 405);
}

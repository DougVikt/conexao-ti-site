export type ImageUploadFolder = "posts" | "team";

export interface UploadedLibraryFile {
  id: string;
  library_item_id: string;
  title: string;
  original_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  display_order: number;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data = await response.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Envia imagem para /api/admin/upload (sharp → WebP ≤ 150 KB → Supabase Storage). */
export async function uploadAdminImage(
  file: File,
  folder: ImageUploadFolder,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  try {
    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await readJson(response);
    if (!response.ok || data.ok !== true || typeof data.url !== "string") {
      return {
        ok: false,
        message: typeof data.message === "string" ? data.message : "Não foi possível enviar a imagem.",
      };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, message: "Falha de conexão ao enviar a imagem. Tente novamente." };
  }
}

/** Envia arquivo para /api/admin/biblioteca/upload (Backblaze B2 privado). */
export async function uploadLibraryFile(input: {
  file: File;
  libraryItemId: string;
  title: string;
}): Promise<{ ok: true; file: UploadedLibraryFile } | { ok: false; message: string }> {
  const body = new FormData();
  body.set("file", input.file);
  body.set("library_item_id", input.libraryItemId);
  body.set("title", input.title);
  try {
    const response = await fetch("/api/admin/biblioteca/upload", { method: "POST", body });
    const data = await readJson(response);
    if (!response.ok || data.ok !== true || !data.file || typeof data.file !== "object") {
      return {
        ok: false,
        message: typeof data.message === "string" ? data.message : "Não foi possível enviar o arquivo.",
      };
    }
    return { ok: true, file: data.file as UploadedLibraryFile };
  } catch {
    return { ok: false, message: "Falha de conexão ao enviar o arquivo. Tente novamente." };
  }
}

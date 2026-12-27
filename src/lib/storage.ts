import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export const PUBLIC_ASSETS_BUCKET = "public-assets";

export type PublicImageFolder = "posts" | "team";

/**
 * Envia uma imagem já processada (WebP ≤ 150 KB) para o bucket público
 * `public-assets` do Supabase Storage usando service_role. Retorna a URL pública.
 */
export async function uploadPublicImage(input: {
  folder: PublicImageFolder;
  buffer: Buffer;
  contentType: string;
}): Promise<{ publicUrl: string; path: string }> {
  const admin = createAdminClient();
  const extension = input.contentType === "image/png" ? "png" : input.contentType === "image/jpeg" ? "jpg" : "webp";
  const path = `${input.folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await admin.storage.from(PUBLIC_ASSETS_BUCKET).upload(path, input.buffer, {
    contentType: input.contentType,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) {
    console.error("[storage] falha no upload", error.name ?? "storage_error");
    throw new Error("Não foi possível enviar a imagem para o armazenamento.");
  }
  const { data } = admin.storage.from(PUBLIC_ASSETS_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("Não foi possível obter a URL pública da imagem.");
  return { publicUrl: data.publicUrl, path };
}

/** Remove um objeto do bucket público (usado ao trocar capa/foto). */
export async function removePublicImageByUrl(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const marker = `/storage/v1/object/public/${PUBLIC_ASSETS_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return;
  const path = url.slice(index + marker.length).split("?")[0];
  if (!path || path.includes("..")) return;
  try {
    const admin = createAdminClient();
    await admin.storage.from(PUBLIC_ASSETS_BUCKET).remove([decodeURIComponent(path)]);
  } catch {
    // Melhor esforço: a imagem antiga pode continuar no bucket sem quebrar o fluxo.
  }
}

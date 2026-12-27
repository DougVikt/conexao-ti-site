import "server-only";

import sharp from "sharp";

export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (entrada)
export const IMAGE_MAX_WIDTH = 1200;
export const IMAGE_TARGET_BYTES = 150 * 1024; // alvo ≤ 150 KB

export type DetectedImageMime = "image/jpeg" | "image/png" | "image/webp";

/** Detecta o MIME real pelos magic bytes (não confia no Content-Type). */
export function detectImageMime(buffer: Uint8Array): DetectedImageMime | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Converte qualquer imagem suportada para WebP no servidor (runtime Node):
 * largura máx. 1200 px, removendo metadados, com alvo ≤ 150 KB
 * (reduz qualidade gradualmente e, se necessário, a largura).
 */
export async function processImageToWebp(input: Buffer): Promise<{ buffer: Buffer; width: number | null; height: number | null }> {
  let width = IMAGE_MAX_WIDTH;
  let quality = 82;
  let output = await sharp(input, { failOn: "none" })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer();

  let attempts = 0;
  while (output.length > IMAGE_TARGET_BYTES && quality > 40 && attempts < 8) {
    quality -= 8;
    attempts += 1;
    output = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
  }

  if (output.length > IMAGE_TARGET_BYTES) {
    width = 900;
    quality = 62;
    for (let i = 0; i < 4 && output.length > IMAGE_TARGET_BYTES && quality >= 38; i += 1) {
      output = await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality })
        .toBuffer();
      quality -= 8;
    }
  }

  const meta = await sharp(output).metadata();
  return { buffer: output, width: meta.width ?? null, height: meta.height ?? null };
}

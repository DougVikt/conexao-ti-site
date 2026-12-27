import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getB2Config } from "@/lib/env";

/**
 * Cliente Backblaze B2 (API S3-compatible) — bucket privado da biblioteca.
 * Credenciais nunca saem do servidor; downloads usam URL assinada curta.
 */

let cachedClient: { signature: string; client: S3Client } | null = null;

function getB2Client(): S3Client {
  const config = getB2Config();
  const signature = `${config.endpoint}|${config.keyId}|${config.region}`;
  if (cachedClient && cachedClient.signature === signature) return cachedClient.client;
  const client = new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    credentials: { accessKeyId: config.keyId, secretAccessKey: config.applicationKey },
    forcePathStyle: true,
  });
  cachedClient = { signature, client };
  return client;
}

export const LIBRARY_UPLOAD_MAX_BYTES = 25 * 1024 * 1024; // 25 MB
export const DOWNLOAD_URL_TTL_SECONDS = 300;

export const LIBRARY_ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "txt",
  "csv",
  "md",
  "zip",
  "rar",
  "7z",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "mp4",
  "mp3",
] as const;

export function sanitizeStorageFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "arquivo";
  const normalized = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  return (normalized || "arquivo").slice(0, 120);
}

export function fileExtension(name: string): string {
  const clean = sanitizeStorageFileName(name);
  const idx = clean.lastIndexOf(".");
  return idx > 0 ? clean.slice(idx + 1).toLowerCase() : "";
}

export async function uploadLibraryObject(input: {
  key: string;
  body: Uint8Array;
  contentType: string;
}): Promise<{ fileId: string; objectKey: string }> {
  const config = getB2Config();
  const response = await getB2Client().send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );
  return { fileId: response.VersionId || input.key, objectKey: input.key };
}

export async function deleteLibraryObject(objectKey: string): Promise<void> {
  const config = getB2Config();
  await getB2Client().send(new DeleteObjectCommand({ Bucket: config.bucketName, Key: objectKey }));
}

export async function createLibraryDownloadUrl(input: {
  objectKey: string;
  fileName: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const config = getB2Config();
  const fallbackName = sanitizeStorageFileName(input.fileName) || "arquivo";
  const encoded = encodeURIComponent(input.fileName);
  const command = new GetObjectCommand({
    Bucket: config.bucketName,
    Key: input.objectKey,
    ResponseContentDisposition: `attachment; filename="${fallbackName}"; filename*=UTF-8''${encoded}`,
  });
  return getSignedUrl(getB2Client(), command, {
    expiresIn: input.expiresInSeconds ?? DOWNLOAD_URL_TTL_SECONDS,
  });
}

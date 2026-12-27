import { getSessionIdleSecretOrNull, isProduction } from "@/lib/env";

export const ACTIVITY_COOKIE_NAME = "ct_last_activity";
export const ACTIVITY_COOKIE_VERSION = "v1";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface ActivityPayload {
  userId: string;
  timestampMs: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

/**
 * Assina o cookie de atividade: `v1.<userId>.<epochMs>.<hmacBase64Url>`.
 * HMAC-SHA-256 sobre `v1.<userId>.<epochMs>` usando SESSION_IDLE_HMAC_SECRET.
 */
export async function signActivityCookie(userId: string, timestampMs: number): Promise<string> {
  const secret = getSessionIdleSecretOrNull();
  if (!secret) {
    throw new Error("SESSION_IDLE_HMAC_SECRET ausente ou inválido (mínimo 32 caracteres).");
  }
  const payload = `${ACTIVITY_COOKIE_VERSION}.${userId}.${Math.trunc(timestampMs)}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

/**
 * Valida assinatura e formato. Fail-closed: qualquer cookie ausente,
 * malformado, com assinatura inválida ou segredo não configurado → null.
 */
export async function verifyActivityCookie(value: string | null | undefined): Promise<ActivityPayload | null> {
  if (!value) return null;
  const secret = getSessionIdleSecretOrNull();
  if (!secret) return null;

  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [version, userId, rawTimestamp, signaturePart] = parts;
  if (version !== ACTIVITY_COOKIE_VERSION) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return null;
  if (!/^\d{10,16}$/.test(rawTimestamp)) return null;
  const timestampMs = Number(rawTimestamp);
  if (!Number.isSafeInteger(timestampMs) || timestampMs <= 0) return null;

  const signature = fromBase64Url(signaturePart);
  if (!signature) return null;

  try {
    const key = await importHmacKey(secret);
    const payload = `${version}.${userId}.${rawTimestamp}`;
    const valid = await crypto.subtle.verify("HMAC", key, signature as unknown as BufferSource, encoder.encode(payload));
    if (!valid) return null;
    return { userId, timestampMs };
  } catch {
    return null;
  }
}

export function activityCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export function expiredActivityCookieOptions() {
  return {
    ...activityCookieOptions(),
    maxAge: 0,
  };
}

// Mantém o decoder referenciado para futuros usos de debug seguro.
void decoder;

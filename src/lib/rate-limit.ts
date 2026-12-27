import "server-only";

/**
 * Rate limiting em janela fixa.
 * - Em produção/Preview usa Upstash Redis REST (UPSTASH_REDIS_REST_URL/TOKEN).
 * - Sem Upstash configurado (ex.: dev local), usa fallback em memória do
 *   processo — suficiente para desenvolvimento, NÃO para serverless.
 */

interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const memoryStore = new Map<string, { count: number; expiresAt: number }>();

function memoryIncrement(bucketKey: string, windowSeconds: number): { count: number } {
  const now = Date.now();
  const existing = memoryStore.get(bucketKey);
  if (!existing || existing.expiresAt <= now) {
    memoryStore.set(bucketKey, { count: 1, expiresAt: now + windowSeconds * 1000 });
    if (memoryStore.size > 5000) {
      for (const [key, value] of memoryStore) {
        if (value.expiresAt <= now) memoryStore.delete(key);
      }
    }
    return { count: 1 };
  }
  existing.count += 1;
  return { count: existing.count };
}

async function upstashIncrement(bucketKey: string, windowSeconds: number): Promise<number | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const response = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", bucketKey],
        ["EXPIRE", bucketKey, windowSeconds],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as Array<{ result?: number; error?: string }>;
    const count = data?.[0]?.result;
    return typeof count === "number" ? count : null;
  } catch {
    return null;
  }
}

export async function hashRateKey(value: string): Promise<string> {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return "empty";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function checkRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const windowBucket = Math.floor(Date.now() / (windowSeconds * 1000));
  const idHash = await hashRateKey(identifier);
  const bucketKey = `ct:rl:${scope}:${idHash}:${windowBucket}`;

  let count = await upstashIncrement(bucketKey, windowSeconds);
  if (count === null) {
    count = memoryIncrement(bucketKey, windowSeconds).count;
  }

  return {
    success: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: windowSeconds,
  };
}

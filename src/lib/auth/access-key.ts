// Chave de acesso de 22 caracteres — fonte única (seção 3.6).
// Alfabeto Base32 estilo Crockford sem caracteres ambíguos: sem I, L, O, U.
// 22 caracteres × 5 bits = 110 bits de entropia (~128 bits de segurança).

export const ACCESS_KEY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const ACCESS_KEY_LENGTH = 22;
export const ACCESS_KEY_REGEX = /^[0-9A-HJKMNP-TV-Z]{22}$/;

/**
 * Normaliza a entrada do usuário: remove espaços/hífens, converte para
 * maiúsculas. Não "corrige" caracteres ambíguos (O, I, L, U continuam
 * inválidos para não aceitar códigos parecidos por engano).
 */
export function normalizeAccessKey(input: string): string {
  return input.replace(/[\s\-_.]/g, "").toUpperCase();
}

export function isValidAccessKey(code: string): boolean {
  return ACCESS_KEY_REGEX.test(code);
}

/** Normaliza e valida. Retorna null se inválida. */
export function parseAccessKey(input: string): string | null {
  const normalized = normalizeAccessKey(input);
  return ACCESS_KEY_REGEX.test(normalized) ? normalized : null;
}

/** Gera um código novo com crypto.getRandomValues e rejection sampling. */
export function generateAccessKey(): string {
  const chars: string[] = [];
  const limit = 256 - (256 % ACCESS_KEY_ALPHABET.length); // 224: múltiplo exato de 32
  const buffer = new Uint8Array(64);
  while (chars.length < ACCESS_KEY_LENGTH) {
    crypto.getRandomValues(buffer);
    for (let i = 0; i < buffer.length && chars.length < ACCESS_KEY_LENGTH; i += 1) {
      const byte = buffer[i];
      if (byte < limit) chars.push(ACCESS_KEY_ALPHABET[byte % ACCESS_KEY_ALPHABET.length]);
    }
  }
  return chars.join("");
}

/** Exibe agrupado 4-4-4-4-4-2 (ex.: ABCD-EFGH-JKMN-PQRS-TVWX-YZ). */
export function formatAccessKey(code: string): string {
  const normalized = normalizeAccessKey(code);
  const groups: string[] = [];
  for (let i = 0; i < normalized.length; i += 4) {
    groups.push(normalized.slice(i, Math.min(i + 4, normalized.length)));
  }
  return groups.join("-");
}

/** Prefixo de 4 caracteres guardado no banco para exibição. */
export function accessKeyPrefix(code: string): string {
  return normalizeAccessKey(code).slice(0, 4);
}

/** SHA-256 em hexadecimal minúsculo (Web Crypto — funciona em Node e Edge). */
export async function hashAccessKey(normalizedCode: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizedCode));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

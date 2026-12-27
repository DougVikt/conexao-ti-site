/**
 * Sanitiza o parâmetro `next` de redirecionamentos.
 * Aceita somente caminho interno começando com `/`; rejeita URL absoluta,
 * protocol-relative (`//`), caracteres de controle, `/auth/*`, `/api/*` e
 * rotas de autenticação (evita loops). Retorna null quando inválido.
 */
export function sanitizeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 512) return null;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return null;
  let pathname: string;
  try {
    const url = new URL(trimmed, "http://internal.local");
    if (url.origin !== "http://internal.local") return null;
    pathname = url.pathname;
  } catch {
    return null;
  }
  if (/^\/(auth|api)(\/|$)/.test(pathname)) return null;
  if (
    pathname === "/login" ||
    pathname === "/cadastro" ||
    pathname === "/recuperar-senha" ||
    pathname === "/redefinir-senha"
  ) {
    return null;
  }
  return trimmed;
}

/** Monta a URL de login com query string preservando `next` sanitizado. */
export function buildLoginUrl(options: { next?: string | null; motivo?: string | null; modo?: string | null } = {}): string {
  const params = new URLSearchParams();
  if (options.modo) params.set("modo", options.modo);
  if (options.motivo) params.set("motivo", options.motivo);
  const next = sanitizeNextPath(options.next);
  if (next) params.set("next", next);
  const qs = params.toString();
  return qs ? `/login?${qs}` : "/login";
}

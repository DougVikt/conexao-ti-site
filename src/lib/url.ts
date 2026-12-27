export type QueryValue = string | number | boolean | null | undefined;

/**
 * Monta uma URL interna com query string, descartando parâmetros vazios/nulos.
 * Usado nos filtros, abas e paginação do painel (estado sempre na URL).
 */
export function withQuery(path: string, params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue;
    const text = String(value);
    if (text.length === 0) continue;
    search.set(key, text);
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

export function firstParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

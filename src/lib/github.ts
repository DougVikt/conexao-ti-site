import "server-only";

/**
 * Validação de repositório GitHub (substitui a fila de aprovação de projetos).
 * Somente URL canônica https://github.com/{owner}/{repo} de repositório
 * público existente; a API do GitHub fornece o `id` numérico único.
 */

export const GITHUB_REPO_URL_REGEX =
  /^https:\/\/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]+)$/;

export interface ParsedRepoUrl {
  owner: string;
  repo: string;
  canonicalUrl: string;
  fullName: string;
}

/**
 * Extrai owner/repo de uma URL GitHub. Aceita barra final e sufixo `.git`,
 * rejeita http, outros domínios, subcaminhos (/tree/...) e query/hash.
 */
export function parseGithubRepoUrl(input: string): ParsedRepoUrl | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300 || /\s/.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return null;
    if (url.hostname.toLowerCase() !== "github.com") return null;
    if (url.search || url.hash || url.port || url.username || url.password) return null;
    let pathname = url.pathname;
    if (pathname.endsWith("/")) pathname = pathname.slice(0, -1);
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length !== 2) return null;
    const owner = decodeURIComponent(segments[0]);
    let repo = decodeURIComponent(segments[1]);
    if (repo.toLowerCase().endsWith(".git")) repo = repo.slice(0, -4);
    if (!owner || !repo || repo === "." || repo === ".." || repo.includes("/")) return null;
    const canonicalUrl = `https://github.com/${owner}/${repo}`;
    if (!GITHUB_REPO_URL_REGEX.test(canonicalUrl)) return null;
    return { owner, repo, canonicalUrl, fullName: `${owner}/${repo}` };
  } catch {
    return null;
  }
}

export type GithubValidationResult =
  | { ok: true; repoUrl: string; githubRepoId: number; fullName: string; description: string | null }
  | { ok: false; code: "invalid_url" | "not_found" | "private" | "unavailable"; message: string };

export async function validateGithubRepo(input: string): Promise<GithubValidationResult> {
  const parsed = parseGithubRepoUrl(input);
  if (!parsed) {
    return {
      ok: false,
      code: "invalid_url",
      message: "Informe o link canônico de um repositório: https://github.com/usuario/repositorio",
    };
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "conexao-ti-site",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  let response: Response;
  try {
    response = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return {
      ok: false,
      code: "unavailable",
      message: "Não foi possível consultar o GitHub agora. Tente novamente em instantes.",
    };
  }

  if (response.status === 404) {
    return {
      ok: false,
      code: "not_found",
      message: "Repositório não encontrado ou privado. Use um repositório público existente.",
    };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "unavailable",
      message: "O GitHub não respondeu corretamente. Tente novamente em instantes.",
    };
  }

  let data: { id?: unknown; private?: unknown; html_url?: unknown; full_name?: unknown; description?: unknown };
  try {
    data = await response.json();
  } catch {
    return { ok: false, code: "unavailable", message: "Resposta inválida do GitHub. Tente novamente." };
  }

  if (data.private === true) {
    return {
      ok: false,
      code: "private",
      message: "Repositório privado não é aceito. Use um repositório público.",
    };
  }
  if (data.private !== false || typeof data.id !== "number" || !Number.isInteger(data.id) || data.id <= 0) {
    return {
      ok: false,
      code: "unavailable",
      message: "Não foi possível validar o repositório no GitHub. Tente novamente.",
    };
  }

  const apiHtmlUrl = typeof data.html_url === "string" ? data.html_url.replace(/\/+$/, "") : "";
  if (!apiHtmlUrl || !GITHUB_REPO_URL_REGEX.test(apiHtmlUrl)) {
    return {
      ok: false,
      code: "unavailable",
      message: "Não foi possível validar o endereço do repositório no GitHub.",
    };
  }
  const apiParsed = parseGithubRepoUrl(apiHtmlUrl);
  if (!apiParsed || apiParsed.owner.toLowerCase() !== parsed.owner.toLowerCase() || apiParsed.repo.toLowerCase() !== parsed.repo.toLowerCase()) {
    return {
      ok: false,
      code: "unavailable",
      message: "O endereço do repositório não corresponde ao informado.",
    };
  }

  return {
    ok: true,
    repoUrl: apiParsed.canonicalUrl,
    githubRepoId: data.id,
    fullName: typeof data.full_name === "string" ? data.full_name : parsed.fullName,
    description: typeof data.description === "string" && data.description.trim() ? data.description.trim() : null,
  };
}

/** Capa sempre derivada de repo_url (Open Graph do GitHub). */
export function projectCoverUrl(repoUrl: string): string {
  const parsed = parseGithubRepoUrl(repoUrl);
  if (!parsed) return "https://opengraph.githubassets.com/1/github/github";
  return `https://opengraph.githubassets.com/1/${parsed.owner}/${parsed.repo}`;
}

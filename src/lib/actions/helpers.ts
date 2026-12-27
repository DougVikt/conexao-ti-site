import "server-only";

import type { ZodError } from "zod";
import { fail, fieldErrorsFromIssues, type ActionResult } from "@/lib/action-result";
import { requireActiveProfile, SessionError, type ActiveProfile } from "@/lib/auth/session";
import type { SupabaseErrorLike } from "@/lib/actions/types";

export const GENERIC_ACTION_ERROR = "Não foi possível concluir a operação. Tente novamente.";
export const FORBIDDEN_ACTION_ERROR = "Sua sessão expirou ou você não tem permissão para esta ação.";

/** Executa um Server Action de página e converte SessionError em ActionResult. */
export async function runAsActiveProfile<T>(
  handler: (profile: ActiveProfile) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const profile = await requireActiveProfile();
    return await handler(profile);
  } catch (error) {
    if (error instanceof SessionError) {
      return fail(
        error.code === "idle"
          ? "Sua sessão expirou por inatividade. Entre novamente."
          : "Sua sessão expirou. Entre novamente.",
        "session_expired",
      );
    }
    throw error;
  }
}

/** Retorna o profile quando é Super Admin ativo; caso contrário null. */
export async function getSuperAdminActor(): Promise<ActiveProfile | null> {
  try {
    const profile = await requireActiveProfile();
    return profile.profileType === "super_admin" ? profile : null;
  } catch {
    return null;
  }
}

export function zodResult(error: ZodError): ActionResult<never> {
  const fieldErrors = fieldErrorsFromIssues(error.issues);
  return {
    ok: false,
    message: "Verifique os campos destacados.",
    code: "validation_error",
    fieldErrors,
  };
}

/** Traduz códigos/constraints do Postgres para mensagens em PT-BR. */
export function mapDatabaseError(error: SupabaseErrorLike, context: { field?: string } = {}): ActionResult<never> {
  const code = error.code ?? "";
  const message = error.message ?? "";
  if (message.includes("posts_limit_reached")) {
    return fail("Limite de 50 posts ativos atingido. Exclua um post antigo para liberar espaço.");
  }
  if (message.includes("project_limit_reached") || message.includes("project_key_limit")) {
    return fail("Limite de 5 projetos atingidos. Remova um projeto antigo para adicionar outro.");
  }
  if (message.includes("public_requires_answer")) {
    return fail("Para publicar a pergunta é obrigatório preencher a resposta.", undefined, {
      answer: "Preencha a resposta antes de publicar.",
    });
  }
  if (code === "23505") {
    if (message.includes("slug")) {
      return fail("Já existe um registro com este endereço (slug).", "slug_taken", {
        [context.field ?? "slug"]: "Este slug já está em uso.",
      });
    }
    if (message.includes("github_repo_id")) {
      return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
        repo_url: "Este repositório já está cadastrado na comunidade.",
      });
    }
    if (message.includes("url")) {
      return fail("Já existe um registro com este link.", "url_taken", {
        url: "Este link já está cadastrado.",
      });
    }
    if (message.includes("label")) {
      return fail("Já existe uma categoria com este nome.", "unique_violation", {
        label: "Já existe uma categoria com este nome.",
      });
    }
    return fail("Já existe um registro com estes dados.", "unique_violation");
  }
  if (code === "23503") {
    return fail("Este registro está vinculado a outros dados e não pode ser excluído.", "fk_violation");
  }
  if (code === "23514") {
    return fail("Alguns dados não respeitam as regras do cadastro. Revise os campos.", "check_violation");
  }
  if (code === "42501" || code === "PGRST301" || code === "PGRST302") {
    return fail(FORBIDDEN_ACTION_ERROR, "forbidden");
  }
  return fail("Não foi possível salvar. Tente novamente em instantes.");
}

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
  if (message.includes("forum_")) {
    const forumError = mapForumError(message);
    if (forumError) return forumError;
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
    if (message.includes("forum_categories_name")) {
      return fail("Já existe uma categoria com este nome.", "unique_violation", {
        name: "Já existe uma categoria com este nome.",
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

/** Traduz os códigos `forum_*` lançados pelas funções/RPCs do fórum. */
function mapForumError(message: string): ActionResult<never> | null {
  const has = (code: string) => message.includes(`forum_${code}`);
  if (has("auth_required")) return fail("Sua sessão expirou. Entre novamente.", "session_expired");
  if (has("active_required")) return fail("Sua conta precisa estar ativa para usar o fórum.", "forbidden");
  if (has("storage_full")) {
    return fail(
      "O fórum atingiu o limite de armazenamento do banco (400 MB) e está temporariamente sem novas publicações. A equipe já foi avisada.",
      "forum_storage_full",
    );
  }
  if (has("invalid_category")) {
    return fail("Fórum inválido ou indisponível para publicação.", "validation_error", {
      category_id: "Selecione um fórum disponível.",
    });
  }
  if (has("category_archived")) return fail("Este fórum está arquivado e não recebe novas mensagens.");
  if (has("staff_only")) return fail("Apenas a equipe pode abrir tópicos neste fórum.");
  if (has("title_only_first")) return fail("O título só pode ser alterado na primeira mensagem do tópico.");
  if (has("title_invalid")) {
    return fail("O título deve ter entre 5 e 120 caracteres.", "validation_error", {
      title: "O título deve ter entre 5 e 120 caracteres.",
    });
  }
  if (has("body_invalid")) {
    return fail("A mensagem deve ter entre 2 e 20.000 caracteres.", "validation_error", {
      body: "A mensagem deve ter entre 2 e 20.000 caracteres.",
    });
  }
  if (has("type_invalid")) return fail("Tipo de tópico inválido.", "validation_error", { type: "Tipo inválido." });
  if (has("tag_too_long")) {
    return fail("Cada tag deve ter no máximo 30 caracteres.", "validation_error", {
      tags: "Cada tag deve ter no máximo 30 caracteres.",
    });
  }
  if (has("tags_limit")) {
    return fail("Use no máximo 5 tags por tópico.", "validation_error", { tags: "Use no máximo 5 tags." });
  }
  if (has("topic_rate_limit")) return fail("Aguarde cerca de 30 segundos antes de criar outro tópico.");
  if (has("post_rate_limit")) return fail("Aguarde alguns segundos antes de enviar outra mensagem.");
  if (has("daily_topic_limit")) return fail("Limite diário de 20 tópicos atingido. Tente novamente amanhã.");
  if (has("daily_post_limit")) return fail("Limite diário de 300 mensagens atingido. Tente novamente amanhã.");
  if (has("topic_not_found")) return fail("Tópico não encontrado ou indisponível.");
  if (has("topic_locked")) return fail("Este tópico está fechado para novas respostas.");
  if (has("post_not_found")) return fail("Mensagem não encontrada ou indisponível.");
  if (has("edit_forbidden")) return fail("Você não pode editar esta mensagem.");
  if (has("edit_expired")) return fail("O prazo de 24 horas para editar esta mensagem expirou.");
  if (has("report_self")) return fail("Você não pode denunciar a própria mensagem.");
  if (has("already_reported")) return fail("Você já tem uma denúncia aberta para esta mensagem.");
  if (has("reply_target_invalid")) return fail("A mensagem citada não pertence a este tópico.");
  if (has("warn_self")) return fail("Você não pode advertir a si mesmo.");
  if (has("warn_forbidden")) return fail("Você não tem permissão para advertir este membro.");
  if (has("member_not_found")) return fail("Membro não encontrado ou inativo.");
  if (has("reason_invalid")) {
    return fail("O motivo deve ter entre 5 e 500 caracteres.", "validation_error", {
      reason: "O motivo deve ter entre 5 e 500 caracteres.",
    });
  }
  if (has("first_post_protected")) {
    return fail("A primeira mensagem do tópico não pode ser ocultada nem excluída; use as ações do tópico.");
  }
  if (has("category_has_children")) {
    return fail("Uma categoria com subfóruns não pode se tornar subfórum.", "validation_error", {
      parent_id: "Esta categoria possui subfóruns.",
    });
  }
  if (has("category_has_topics")) {
    return fail("Uma categoria com tópicos não pode se tornar subfórum.", "validation_error", {
      parent_id: "Esta categoria possui tópicos.",
    });
  }
  if (has("invalid_parent")) {
    return fail("Categoria-pai inválida: a hierarquia do fórum tem no máximo dois níveis.", "validation_error", {
      parent_id: "Selecione uma categoria principal válida.",
    });
  }
  if (has("invalid_action")) return fail("Ação de moderação inválida.");
  if (has("forbidden")) return fail(FORBIDDEN_ACTION_ERROR, "forbidden");
  return null;
}

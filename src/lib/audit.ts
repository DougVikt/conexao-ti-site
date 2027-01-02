import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Catálogo de ações de auditoria (convenção entidade.acao, snake_case).
 * Nunca gravar código puro de chave, hash, senha ou token em auditoria.
 */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "profile.approved": "Administrador aprovado",
  "profile.inactivated": "Usuário inativado",
  "profile.reactivated": "Usuário reativado",
  "profile.type_changed": "Perfil alterado",
  "profile.email_confirmed": "E-mail de administrador confirmado",
  "profile.sessions_invalidated": "Sessões do usuário invalidadas",
  "admin_permissions.updated": "Permissões atualizadas",
  "access_key.created": "Chave de acesso criada",
  "access_key.revoked": "Chave de acesso revogada",
  "group.created": "Grupo criado",
  "group.updated": "Grupo atualizado",
  "group.deleted": "Grupo excluído",
  "question.deleted": "Pergunta excluída",
  "support_message.updated": "Mensagem de suporte atualizada",
  "support_message.deleted": "Mensagem de suporte excluída",
  "forum_topic.moderated": "Tópico moderado",
  "forum_topic.moved": "Tópico movido",
  "forum_topic.deleted": "Tópico excluído",
  "forum_post.moderated": "Mensagem moderada",
  "forum_post.edited": "Mensagem editada pela moderação",
  "forum_post.deleted": "Mensagem excluída",
  "forum_report.resolved": "Denúncia resolvida",
  "forum_report.reopened": "Denúncia reaberta",
  "forum_warning.created": "Advertência aplicada",
  "forum_category.created": "Categoria do fórum criada",
  "forum_category.updated": "Categoria do fórum atualizada",
  "forum_category.deleted": "Categoria do fórum excluída",
  "post.soft_deleted": "Post excluído (soft delete)",
  "project.soft_deleted": "Projeto excluído (soft delete)",
};

export const AUDIT_ENTITIES = [
  "profiles",
  "admin_permissions",
  "access_keys",
  "groups",
  "questions",
  "support_messages",
  "posts",
  "projects",
  "library_items",
  "notices",
  "calendar_events",
  "team_members",
  "channels",
  "forum_topics",
  "forum_posts",
  "forum_categories",
  "forum_reports",
  "forum_warnings",
] as const;

export interface AuditChangeInput {
  field: string;
  oldValue?: string | number | boolean | null;
  newValue?: string | number | boolean | null;
}

export interface AuditLogInput {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  changes?: AuditChangeInput[];
}

function normalizeAuditValue(value: string | number | boolean | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

/**
 * Grava audit_logs + audit_log_changes via service_role (não há policy de
 * escrita para clientes). Erros são logados sem dados sensíveis e não
 * derrubam a operação principal.
 */
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: log, error } = await admin
      .from("audit_logs")
      .insert({
        actor_id: input.actorId,
        action: input.action,
        entity: input.entity,
        entity_id: input.entityId ?? null,
      })
      .select("id")
      .single();
    if (error || !log) {
      console.error("[audit] falha ao gravar log", input.action, error?.code ?? "unknown");
      return;
    }
    const changes = (input.changes ?? [])
      .map((change) => ({
        audit_log_id: log.id,
        field: change.field,
        old_value: normalizeAuditValue(change.oldValue),
        new_value: normalizeAuditValue(change.newValue),
      }))
      .filter((change) => change.old_value !== change.new_value);
    if (changes.length > 0) {
      const { error: changesError } = await admin.from("audit_log_changes").insert(changes);
      if (changesError) {
        console.error("[audit] falha ao gravar mudanças", input.action, changesError.code ?? "unknown");
      }
    }
  } catch (error) {
    console.error("[audit] erro inesperado", input.action, error instanceof Error ? error.name : "unknown");
  }
}

import { truncate } from "@/lib/format";
import type {
  ForumAuthorRow,
  ForumNotificationType,
  ForumReportStatus,
  ForumTopicType,
  ProfileType,
} from "@/types/database";

/**
 * Constantes, rótulos e helpers do fórum compartilhados entre servidor e
 * cliente. Não importar módulos server-only aqui.
 */

export const FORUM_BASE = "/inicio/forum";
/** Avatar padrão (sempre vindo de profile_avatars; nunca URL livre). */
export const FORUM_DEFAULT_AVATAR = "/avatares/generico.png";
export const FORUM_TOPICS_PER_PAGE = 10;
export const FORUM_POSTS_PER_PAGE = 10;
export const FORUM_MEMBERS_PER_PAGE = 20;
export const FORUM_EDIT_WINDOW_HOURS = 24;
export const FORUM_MAX_TAGS = 5;
export const FORUM_TAG_MAX_LENGTH = 30;
export const FORUM_TITLE_MIN = 5;
export const FORUM_TITLE_MAX = 120;
export const FORUM_BODY_MIN = 2;
export const FORUM_BODY_MAX = 20000;
export const FORUM_REASON_MIN = 5;
export const FORUM_REASON_MAX = 500;
export const FORUM_BIO_MAX = 500;
export const FORUM_SIGNATURE_MAX = 200;
export const FORUM_STORAGE_LIMIT_BYTES = 419430400; // 400 MB
export const FORUM_STORAGE_WARNING_PERCENT = 80;

export const FORUM_TOPIC_TYPES = ["discussao", "duvida", "tutorial", "material", "projeto"] as const;

export const FORUM_TOPIC_TYPE_LABELS: Record<ForumTopicType, string> = {
  discussao: "Discussão",
  duvida: "Dúvida",
  tutorial: "Tutorial",
  material: "Compartilhamento de material",
  projeto: "Apresentação de projeto",
};

export const FORUM_TOPIC_TYPE_SHORT_LABELS: Record<ForumTopicType, string> = {
  discussao: "Discussão",
  duvida: "Dúvida",
  tutorial: "Tutorial",
  material: "Material",
  projeto: "Projeto",
};

export const FORUM_TOPIC_TYPE_ICONS: Record<ForumTopicType, string> = {
  discussao: "bi-chat-left-text",
  duvida: "bi-patch-question",
  tutorial: "bi-journal-code",
  material: "bi-folder2-open",
  projeto: "bi-diagram-3",
};

export const FORUM_TOPIC_TYPE_PILL: Record<ForumTopicType, string> = {
  discussao: "pill-info",
  duvida: "pill-warn",
  tutorial: "pill-success",
  material: "pill-alt",
  projeto: "pill-info",
};

export const FORUM_NOTIFICATION_LABELS: Record<ForumNotificationType, string> = {
  resposta: "respondeu sua mensagem",
  acompanhado: "respondeu um tópico acompanhado",
};

export const FORUM_REPORT_STATUSES = ["aberta", "resolvida"] as const;

export const FORUM_REPORT_STATUS_LABELS: Record<ForumReportStatus, string> = {
  aberta: "Aberta",
  resolvida: "Resolvida",
};

export const FORUM_LISTS = ["meus", "favoritos", "acompanhados"] as const;

export const FORUM_LIST_LABELS: Record<(typeof FORUM_LISTS)[number], string> = {
  meus: "Meus tópicos",
  favoritos: "Favoritos",
  acompanhados: "Acompanhados",
};

export const FORUM_FILTERS = [
  { value: "", label: "Todos" },
  { value: "sem-respostas", label: "Sem respostas" },
  { value: "com-respostas", label: "Com respostas" },
  { value: "resolvidos", label: "Resolvidos" },
  { value: "nao-resolvidos", label: "Não resolvidos" },
] as const;

export const FORUM_SORTS = [
  { value: "recentes", label: "Mais recentes" },
  { value: "antigos", label: "Mais antigos" },
] as const;

export const FORUM_FILTER_VALUES = FORUM_FILTERS.map((item) => item.value).filter(Boolean);
export const FORUM_SORT_VALUES = FORUM_SORTS.map((item) => item.value);

export const FORUM_ROLE_LABELS: Record<ProfileType, string> = {
  super_admin: "Super Admin",
  admin: "Administrador",
  user: "Membro",
};

export interface ForumRoleBadgeInfo {
  icon: string;
  label: string;
  className: string;
}

/**
 * Selo de papel exibido ao lado do nome no fórum. A biblioteca Bootstrap
 * Icons não tem coroa; usamos `bi-award-fill` para o Super Admin e
 * `bi-shield-fill` para o Admin.
 */
export function forumRoleBadge(profileType: ProfileType): ForumRoleBadgeInfo | null {
  if (profileType === "super_admin") {
    return { icon: "bi-award-fill", label: "Super Admin", className: "forum-role forum-role--super" };
  }
  if (profileType === "admin") {
    return { icon: "bi-shield-fill", label: "Administrador", className: "forum-role forum-role--admin" };
  }
  return null;
}

export function isForumTopicType(value: string | null | undefined): value is ForumTopicType {
  return Boolean(value && (FORUM_TOPIC_TYPES as readonly string[]).includes(value));
}

export function isForumList(value: string | null | undefined): value is (typeof FORUM_LISTS)[number] {
  return Boolean(value && (FORUM_LISTS as readonly string[]).includes(value));
}

export function isForumFilter(value: string | null | undefined): value is string {
  return Boolean(value && (FORUM_FILTER_VALUES as readonly string[]).includes(value));
}

export function isForumSort(value: string | null | undefined): value is string {
  return Boolean(value && (FORUM_SORT_VALUES as readonly string[]).includes(value));
}

export function forumTopicTypeLabel(type: string): string {
  return isForumTopicType(type) ? FORUM_TOPIC_TYPE_LABELS[type] : "Discussão";
}

export function forumTopicTypeIcon(type: string): string {
  return isForumTopicType(type) ? FORUM_TOPIC_TYPE_ICONS[type] : "bi-chat-left-text";
}

export function forumReportStatusLabel(status: string): string {
  return status === "resolvida" ? FORUM_REPORT_STATUS_LABELS.resolvida : FORUM_REPORT_STATUS_LABELS.aberta;
}

export function forumCategoryHref(slug: string): string {
  return `${FORUM_BASE}/categoria/${encodeURIComponent(slug)}`;
}

export function forumTopicHref(topicId: string, postId?: string | null): string {
  return postId
    ? `${FORUM_BASE}/topico/${topicId}?post=${encodeURIComponent(postId)}`
    : `${FORUM_BASE}/topico/${topicId}`;
}

export function forumMemberHref(profileId: string): string {
  return `${FORUM_BASE}/membros/${profileId}`;
}

/** Separa tags digitadas por vírgula/ponto e vírgula, normaliza e remove duplicadas. */
export function parseForumTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const piece of raw.split(/[,\n;]+/)) {
    const tag = piece.trim().replace(/\s+/g, " ").toLowerCase();
    if (!tag) continue;
    if (seen.has(tag)) continue;
    seen.add(tag);
    result.push(tag);
  }
  return result;
}

const BBCODE_STRIP_RE =
  /\[code(?:=[^\]]*)?\][\s\S]*?\[\/code\]|\[(?:b|i|u|list|quote|url|img|code)(?:=[^\]]*)?\]|\[\/(?:b|i|u|list|quote|url|img|code)\]|\[\*\]/gi;

/** Remove marcações BBCode para gerar resumos em texto puro. */
export function stripForumBbcode(source: string): string {
  return String(source ?? "")
    .replace(BBCODE_STRIP_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function forumExcerpt(source: string, max = 180): string {
  return truncate(stripForumBbcode(source), max);
}

/** Mesma regra de edição do autor no banco: até 24 horas após publicar. */
export function isWithinForumEditWindow(createdAt: string, now: number = Date.now()): boolean {
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return false;
  return now - created <= FORUM_EDIT_WINDOW_HOURS * 60 * 60 * 1000;
}

/** Entidades do fórum registradas em audit_logs (leitura pelo staff do fórum). */
export const FORUM_AUDIT_ENTITIES = [
  "forum_topics",
  "forum_posts",
  "forum_categories",
  "forum_reports",
  "forum_warnings",
] as const;

/** Permissões do módulo `forum` para o contexto de quem está visualizando. */
export interface ForumViewerPermissions {
  isSuperAdmin: boolean;
  /** Super Admin ou admin com qualquer ação do módulo `forum`. */
  isForumStaff: boolean;
  /** Ação `update`: moderar tópicos/mensagens, advertir, resolver denúncias. */
  canModerate: boolean;
  /** Ação `create`: abrir tópicos em fóruns "só equipe" e mover para eles. */
  canCreateStaffTopics: boolean;
  /** Ação `delete`: excluir definitivamente tópicos/mensagens. */
  canDelete: boolean;
}

export interface ForumPostView {
  id: string;
  authorId: string | null;
  author: ForumAuthorRow | null;
  body: string;
  replyTo: string | null;
  isHidden: boolean;
  editedAt: string | null;
  editedByName: string | null;
  createdAt: string;
  isFirst: boolean;
  canEdit: boolean;
  canReport: boolean;
  /** Pode ocultar/reexibir (update) — nunca na primeira mensagem. */
  canModerate: boolean;
  /** Pode excluir definitivamente (delete) — nunca na primeira mensagem. */
  canDelete: boolean;
}

export interface ForumNotificationView {
  id: string;
  type: ForumNotificationType;
  readAt: string | null;
  createdAt: string;
  topicId: string;
  topicTitle: string;
  postId: string;
  actor: ForumAuthorRow | null;
}

export interface ForumReportView {
  id: string;
  status: ForumReportStatus;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
  reporterName: string;
  resolverName: string | null;
  postId: string | null;
  postExcerpt: string | null;
  postHidden: boolean;
  topicId: string | null;
  topicTitle: string | null;
  postAuthorId: string | null;
  postAuthorName: string | null;
}

export interface ForumWarningView {
  id: string;
  userId: string | null;
  userName: string;
  moderatorName: string;
  reason: string;
  createdAt: string;
}

export interface ForumHistoryChange {
  field: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface ForumHistoryEntry {
  id: string;
  createdAt: string;
  actorName: string;
  action: string;
  actionLabel: string;
  entity: string;
  entityId: string | null;
  changes: ForumHistoryChange[];
}

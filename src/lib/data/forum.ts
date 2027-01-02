import "server-only";

import { AUDIT_ACTION_LABELS } from "@/lib/audit";
import {
  canAccessModule,
  canPerform,
  emptyPermissions,
  type PermissionsMap,
} from "@/lib/auth/permissions";
import { loadAdminPermissions } from "@/lib/auth/permissions-server";
import type { ActiveProfile } from "@/lib/auth/session";
import {
  FORUM_AUDIT_ENTITIES,
  FORUM_MEMBERS_PER_PAGE,
  FORUM_POSTS_PER_PAGE,
  forumExcerpt,
  type ForumHistoryEntry,
  type ForumNotificationView,
  type ForumReportView,
  type ForumViewerPermissions,
  type ForumWarningView,
} from "@/lib/forum";
import { slugify } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  ForumAuthorRow,
  ForumGlobalStatsRow,
  ForumIndexStatRow,
  ForumMemberRow,
  ForumRecentPostRow,
  ForumStorageStatusRow,
  ForumTopicListRow,
  ForumTopicType,
  Tables,
} from "@/types/database";

export type ForumCategoryRow = Tables<"forum_categories">;
export type ForumTopicRow = Tables<"forum_topics">;
export type ForumPostRow = Tables<"forum_posts">;
export type ForumNotificationRow = Tables<"forum_notifications">;
export type ForumProfileRow = Tables<"forum_profiles">;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

/* ============================================================
   Permissões do módulo no contexto do fórum
   ============================================================ */

export async function getForumViewerPermissions(profile: ActiveProfile): Promise<{
  viewer: ForumViewerPermissions;
  permissions: PermissionsMap;
}> {
  if (profile.profileType === "user") {
    const viewer: ForumViewerPermissions = {
      isSuperAdmin: false,
      isForumStaff: false,
      canModerate: false,
      canCreateStaffTopics: false,
      canDelete: false,
    };
    return { viewer, permissions: emptyPermissions() };
  }
  const permissions =
    profile.profileType === "admin"
      ? await loadAdminPermissions(profile.id, profile.profileType)
      : emptyPermissions();
  const isSuperAdmin = profile.profileType === "super_admin";
  const isForumStaff = isSuperAdmin || canAccessModule(profile.profileType, permissions, "forum");
  const viewer: ForumViewerPermissions = {
    isSuperAdmin,
    isForumStaff,
    canModerate: canPerform(profile.profileType, permissions, "forum", "update"),
    canCreateStaffTopics: canPerform(profile.profileType, permissions, "forum", "create"),
    canDelete: canPerform(profile.profileType, permissions, "forum", "delete"),
  };
  return { viewer, permissions };
}

/* ============================================================
   Categorias
   ============================================================ */

export async function getForumCategories(): Promise<ForumCategoryRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("forum_categories")
      .select("*")
      .order("position", { ascending: true })
      .order("name", { ascending: true });
    if (error) {
      console.error("[forum] falha ao carregar categorias", error.code ?? "unknown");
      return [];
    }
    return (data ?? []) as ForumCategoryRow[];
  } catch {
    return [];
  }
}

/* ============================================================
   Estatísticas e disjuntor
   ============================================================ */

export async function getForumIndexStats(): Promise<ForumIndexStatRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_index_stats");
    if (error) {
      console.error("[forum] falha ao carregar estatísticas do índice", error.code ?? "unknown");
      return [];
    }
    return (data ?? []) as unknown as ForumIndexStatRow[];
  } catch {
    return [];
  }
}

export async function getForumGlobalStats(): Promise<ForumGlobalStatsRow> {
  const empty: ForumGlobalStatsRow = {
    members: 0,
    topics: 0,
    posts: 0,
    newest_member_id: null,
    newest_member_name: null,
  };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_global_stats");
    if (error) {
      console.error("[forum] falha ao carregar estatísticas globais", error.code ?? "unknown");
      return empty;
    }
    const rows = (data ?? []) as unknown as ForumGlobalStatsRow[];
    return rows[0] ?? empty;
  } catch {
    return empty;
  }
}

export async function getForumStorageStatus(): Promise<ForumStorageStatusRow | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_storage_status");
    if (error) {
      console.error("[forum] falha ao consultar armazenamento", error.code ?? "unknown");
      return null;
    }
    const rows = (data ?? []) as unknown as ForumStorageStatusRow[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/* ============================================================
   Autores / membros
   ============================================================ */

export async function getForumAuthors(ids: (string | null | undefined)[]): Promise<Map<string, ForumAuthorRow>> {
  const map = new Map<string, ForumAuthorRow>();
  const unique = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  if (unique.length === 0) return map;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_authors", { p_ids: unique });
    if (error) {
      console.error("[forum] falha ao carregar autores", error.code ?? "unknown");
      return map;
    }
    for (const row of (data ?? []) as unknown as ForumAuthorRow[]) map.set(row.id, row);
  } catch {
    // mantém mapa vazio
  }
  return map;
}

export async function getForumMembers(
  search: string | null,
  page: number,
): Promise<{ items: ForumMemberRow[]; total: number; page: number; pages: number }> {
  const safePage = Math.max(1, Math.trunc(page) || 1);
  const offset = (safePage - 1) * FORUM_MEMBERS_PER_PAGE;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_members", {
      p_search: search && search.trim() ? search.trim() : null,
      p_limit: FORUM_MEMBERS_PER_PAGE,
      p_offset: offset,
    });
    if (error) {
      console.error("[forum] falha ao carregar membros", error.code ?? "unknown");
      return { items: [], total: 0, page: safePage, pages: 1 };
    }
    const items = (data ?? []) as unknown as ForumMemberRow[];
    const total = items[0]?.total_count ?? 0;
    return { items, total, page: safePage, pages: Math.max(1, Math.ceil(total / FORUM_MEMBERS_PER_PAGE)) };
  } catch {
    return { items: [], total: 0, page: safePage, pages: 1 };
  }
}

export async function getForumMemberProfile(profileId: string): Promise<{
  profile: ForumAuthorRow | null;
  recent: ForumRecentPostRow[];
}> {
  try {
    const supabase = await createClient();
    const [authors, recentRes] = await Promise.all([
      getForumAuthors([profileId]),
      supabase.rpc("forum_member_recent_posts", { p_profile_id: profileId, p_limit: 10 }),
    ]);
    if (recentRes.error) {
      console.error("[forum] falha ao carregar mensagens recentes", recentRes.error.code ?? "unknown");
    }
    return {
      profile: authors.get(profileId) ?? null,
      recent: (recentRes.data ?? []) as unknown as ForumRecentPostRow[],
    };
  } catch {
    return { profile: null, recent: [] };
  }
}

/* ============================================================
   Tópicos e mensagens
   ============================================================ */

export interface ForumTopicQuery {
  categoryId?: string | null;
  search?: string | null;
  filter?: string | null;
  type?: string | null;
  list?: string | null;
  tag?: string | null;
  sort?: string | null;
  page?: number;
  size?: number;
  pinnedFirst?: boolean;
}

export async function getForumTopics(
  query: ForumTopicQuery,
): Promise<{ items: ForumTopicListRow[]; total: number; page: number; size: number; pages: number }> {
  const page = Math.max(1, Math.trunc(query.page ?? 1) || 1);
  const size = Math.min(50, Math.max(1, Math.trunc(query.size ?? 10) || 10));
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_list_topics", {
      p_category_id: query.categoryId ?? null,
      p_search: query.search ?? null,
      p_filter: query.filter ?? null,
      p_type: query.type ?? null,
      p_list: query.list ?? null,
      p_tag: query.tag ?? null,
      p_sort: query.sort ?? null,
      p_page: page,
      p_size: size,
      p_pinned_first: Boolean(query.pinnedFirst),
    });
    if (error) {
      console.error("[forum] falha ao listar tópicos", error.code ?? "unknown");
      return { items: [], total: 0, page, size, pages: 1 };
    }
    const items = (data ?? []) as unknown as ForumTopicListRow[];
    const total = items[0]?.total_count ?? 0;
    return { items, total, page, size, pages: Math.max(1, Math.ceil(total / size)) };
  } catch {
    return { items: [], total: 0, page, size, pages: 1 };
  }
}

export async function getForumTopicById(topicId: string): Promise<ForumTopicRow | null> {
  if (!isUuid(topicId)) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("forum_topics").select("*").eq("id", topicId).maybeSingle();
    if (error) {
      console.error("[forum] falha ao carregar tópico", error.code ?? "unknown");
      return null;
    }
    return (data as ForumTopicRow | null) ?? null;
  } catch {
    return null;
  }
}

export async function getForumTopicTags(topicId: string): Promise<string[]> {
  try {
    const supabase = await createClient();
    const { data: links, error } = await supabase
      .from("forum_topic_tags")
      .select("tag_id")
      .eq("topic_id", topicId);
    if (error || !links || links.length === 0) return [];
    const tagIds = links.map((row) => row.tag_id);
    const { data: tags } = await supabase.from("forum_tags").select("name").in("id", tagIds);
    return (tags ?? []).map((tag) => tag.name).sort((a, b) => a.localeCompare(b, "pt-BR"));
  } catch {
    return [];
  }
}

export async function getForumPostPage(postId: string): Promise<number> {
  if (!isUuid(postId)) return 1;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_post_page", {
      p_post_id: postId,
      p_page_size: FORUM_POSTS_PER_PAGE,
    });
    if (error) return 1;
    const page = typeof data === "number" ? data : Number(data);
    return Number.isFinite(page) && page >= 1 ? Math.trunc(page) : 1;
  } catch {
    return 1;
  }
}

export async function getForumPostsPage(
  topicId: string,
  requestedPage: number,
): Promise<{ items: ForumPostRow[]; total: number; page: number; pages: number }> {
  const safePage = Math.max(1, Math.trunc(requestedPage) || 1);
  const fallback = { items: [] as ForumPostRow[], total: 0, page: safePage, pages: 1 };
  if (!isUuid(topicId)) return fallback;
  try {
    const supabase = await createClient();
    const load = async (page: number) => {
      const from = (page - 1) * FORUM_POSTS_PER_PAGE;
      return supabase
        .from("forum_posts")
        .select("*", { count: "exact" })
        .eq("topic_id", topicId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + FORUM_POSTS_PER_PAGE - 1);
    };
    const first = await load(safePage);
    if (first.error) {
      console.error("[forum] falha ao carregar mensagens", first.error.code ?? "unknown");
      return fallback;
    }
    const total = first.count ?? 0;
    const pages = Math.max(1, Math.ceil(total / FORUM_POSTS_PER_PAGE));
    if (total > 0 && safePage > pages) {
      const last = await load(pages);
      if (!last.error) {
        return { items: (last.data ?? []) as ForumPostRow[], total, page: pages, pages };
      }
    }
    return { items: (first.data ?? []) as ForumPostRow[], total, page: safePage, pages };
  } catch {
    return fallback;
  }
}

export async function getForumTopicEngagement(
  topicId: string,
  profileId: string,
): Promise<{ likes: number; liked: boolean; bookmarked: boolean; subscribed: boolean }> {
  const empty = { likes: 0, liked: false, bookmarked: false, subscribed: false };
  if (!isUuid(topicId)) return empty;
  try {
    const supabase = await createClient();
    const [likesRes, likedRes, bookmarkRes, subRes] = await Promise.all([
      supabase.from("forum_reactions").select("topic_id", { count: "exact", head: true }).eq("topic_id", topicId),
      supabase
        .from("forum_reactions")
        .select("topic_id")
        .eq("topic_id", topicId)
        .eq("profile_id", profileId)
        .maybeSingle(),
      supabase
        .from("forum_bookmarks")
        .select("topic_id")
        .eq("topic_id", topicId)
        .eq("profile_id", profileId)
        .maybeSingle(),
      supabase
        .from("forum_subscriptions")
        .select("topic_id")
        .eq("topic_id", topicId)
        .eq("profile_id", profileId)
        .maybeSingle(),
    ]);
    return {
      likes: likesRes.count ?? 0,
      liked: Boolean(likedRes.data),
      bookmarked: Boolean(bookmarkRes.data),
      subscribed: Boolean(subRes.data),
    };
  } catch {
    return empty;
  }
}

/* ============================================================
   Perfil do fórum e notificações
   ============================================================ */

export async function getOwnForumProfile(profileId: string): Promise<{ bio: string; signature: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("forum_profiles")
      .select("bio, signature")
      .eq("profile_id", profileId)
      .maybeSingle();
    if (error) {
      console.error("[forum] falha ao carregar perfil do fórum", error.code ?? "unknown");
      return { bio: "", signature: "" };
    }
    return { bio: data?.bio ?? "", signature: data?.signature ?? "" };
  } catch {
    return { bio: "", signature: "" };
  }
}

export async function getUnreadForumNotificationsCount(profileId: string): Promise<number> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from("forum_notifications")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profileId)
      .is("read_at", null);
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function getForumNotifications(profileId: string): Promise<ForumNotificationView[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("forum_notifications")
      .select("id, profile_id, actor_id, topic_id, post_id, type, read_at, created_at")
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      console.error("[forum] falha ao carregar notificações", error.code ?? "unknown");
      return [];
    }
    const rows = (data ?? []) as ForumNotificationRow[];
    if (rows.length === 0) return [];
    const topicIds = Array.from(new Set(rows.map((row) => row.topic_id)));
    const [authors, topicsRes] = await Promise.all([
      getForumAuthors(rows.map((row) => row.actor_id)),
      supabase.from("forum_topics").select("id, title").in("id", topicIds),
    ]);
    const titles = new Map<string, string>();
    for (const topic of topicsRes.data ?? []) titles.set(topic.id, topic.title);
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      readAt: row.read_at,
      createdAt: row.created_at,
      topicId: row.topic_id,
      topicTitle: titles.get(row.topic_id) ?? "Tópico",
      postId: row.post_id,
      actor: row.actor_id ? authors.get(row.actor_id) ?? null : null,
    }));
  } catch {
    return [];
  }
}

/* ============================================================
   Administração / moderação
   ============================================================ */

export async function getOpenForumReportsCount(): Promise<number> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from("forum_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "aberta");
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function getForumReports(): Promise<ForumReportView[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("forum_reports")
      .select("id, post_id, reporter_id, reason, status, resolved_by, resolved_at, created_at")
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) {
      console.error("[forum] falha ao carregar denúncias", error.code ?? "unknown");
      return [];
    }
    const reports = data ?? [];
    const postIds = Array.from(new Set(reports.map((row) => row.post_id).filter((id): id is string => Boolean(id))));
    const postsRes =
      postIds.length > 0
        ? await supabase
            .from("forum_posts")
            .select("id, topic_id, author_id, body, is_hidden")
            .in("id", postIds)
        : { data: [] as { id: string; topic_id: string; author_id: string | null; body: string; is_hidden: boolean }[] };
    const posts = postsRes.data ?? [];
    const postMap = new Map(posts.map((post) => [post.id, post]));
    const topicIds = Array.from(new Set(posts.map((post) => post.topic_id)));
    const topicsRes =
      topicIds.length > 0
        ? await supabase.from("forum_topics").select("id, title").in("id", topicIds)
        : { data: [] as { id: string; title: string }[] };
    const topicMap = new Map((topicsRes.data ?? []).map((topic) => [topic.id, topic.title]));

    const personIds: (string | null)[] = [];
    for (const row of reports) {
      personIds.push(row.reporter_id, row.resolved_by);
      const post = row.post_id ? postMap.get(row.post_id) : null;
      personIds.push(post?.author_id ?? null);
    }
    const names = await getProfileNames(personIds);

    return reports.map((row) => {
      const post = row.post_id ? postMap.get(row.post_id) ?? null : null;
      return {
        id: row.id,
        status: row.status,
        reason: row.reason,
        createdAt: row.created_at,
        resolvedAt: row.resolved_at,
        reporterName: row.reporter_id ? names.get(row.reporter_id) ?? "Conta removida" : "Conta removida",
        resolverName: row.resolved_by ? names.get(row.resolved_by) ?? "Administração" : null,
        postId: post ? post.id : null,
        postExcerpt: post ? forumExcerpt(post.body, 240) : null,
        postHidden: post ? post.is_hidden : false,
        topicId: post ? post.topic_id : null,
        topicTitle: post ? topicMap.get(post.topic_id) ?? "Tópico" : null,
        postAuthorId: post?.author_id ?? null,
        postAuthorName: post?.author_id ? names.get(post.author_id) ?? "Conta removida" : null,
      };
    });
  } catch {
    return [];
  }
}

export async function getForumWarnings(): Promise<ForumWarningView[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("forum_warnings")
      .select("id, user_id, moderator_id, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error("[forum] falha ao carregar advertências", error.code ?? "unknown");
      return [];
    }
    const warnings = data ?? [];
    const names = await getProfileNames(warnings.flatMap((row) => [row.user_id, row.moderator_id]));
    return warnings.map((row) => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_id ? names.get(row.user_id) ?? "Conta removida" : "Conta removida",
      moderatorName: row.moderator_id ? names.get(row.moderator_id) ?? "Administração" : "Administração",
      reason: row.reason,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}

/** Membros ativos que o viewer pode advertir (admin só usuários; Super Admin, admins e usuários). */
export async function getForumWarnableMembers(viewer: {
  id: string;
  profileType: ActiveProfile["profileType"];
}): Promise<{ id: string; fullName: string; profileType: string }[]> {
  try {
    const supabase = await createClient();
    let query = supabase
      .from("profiles")
      .select("id, full_name, profile_type")
      .eq("status", "ativo")
      .neq("id", viewer.id)
      .order("full_name", { ascending: true })
      .limit(500);
    if (viewer.profileType !== "super_admin") {
      query = query.eq("profile_type", "user");
    }
    const { data, error } = await query;
    if (error) return [];
    return (data ?? []).map((row) => ({
      id: row.id,
      fullName: row.full_name,
      profileType: row.profile_type,
    }));
  } catch {
    return [];
  }
}

export async function getForumHistory(): Promise<ForumHistoryEntry[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("audit_logs")
      .select("id, actor_id, action, entity, entity_id, created_at")
      .in("entity", [...FORUM_AUDIT_ENTITIES])
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error("[forum] falha ao carregar histórico", error.code ?? "unknown");
      return [];
    }
    const logs = data ?? [];
    if (logs.length === 0) return [];
    const logIds = logs.map((log) => log.id);
    const actorIds = logs.map((log) => log.actor_id).filter((id): id is string => Boolean(id));
    const [changesRes, names] = await Promise.all([
      supabase.from("audit_log_changes").select("audit_log_id, field, old_value, new_value").in("audit_log_id", logIds),
      getProfileNames(actorIds),
    ]);
    const changesByLog = new Map<string, ForumHistoryEntry["changes"]>();
    for (const change of changesRes.data ?? []) {
      const list = changesByLog.get(change.audit_log_id) ?? [];
      list.push({ field: change.field, oldValue: change.old_value, newValue: change.new_value });
      changesByLog.set(change.audit_log_id, list);
    }
    return logs.map((log) => ({
      id: log.id,
      createdAt: log.created_at,
      actorName: log.actor_id ? names.get(log.actor_id) ?? "Administração" : "Sistema",
      action: log.action,
      actionLabel: AUDIT_ACTION_LABELS[log.action] ?? log.action,
      entity: log.entity,
      entityId: log.entity_id,
      changes: changesByLog.get(log.id) ?? [],
    }));
  } catch {
    return [];
  }
}

export async function getProfileNames(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  if (unique.length === 0) return map;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("id, full_name").in("id", unique);
    for (const row of data ?? []) map.set(row.id, row.full_name);
  } catch {
    // sem nomes
  }
  return map;
}

/* ============================================================
   Helpers de página
   ============================================================ */

export function sortForumCategories(categories: ForumCategoryRow[]): {
  areas: ForumCategoryRow[];
  childrenByParent: Map<string, ForumCategoryRow[]>;
} {
  const areas = categories.filter((category) => category.parent_id === null);
  const childrenByParent = new Map<string, ForumCategoryRow[]>();
  for (const category of categories) {
    if (!category.parent_id) continue;
    const list = childrenByParent.get(category.parent_id) ?? [];
    list.push(category);
    childrenByParent.set(category.parent_id, list);
  }
  const byPositionThenName = (a: ForumCategoryRow, b: ForumCategoryRow) =>
    a.position - b.position || a.name.localeCompare(b.name, "pt-BR");
  areas.sort(byPositionThenName);
  for (const list of childrenByParent.values()) list.sort(byPositionThenName);
  return { areas, childrenByParent };
}

/** Indica se o membro pode abrir tópicos na categoria (subfórum). */
export function canPostInForumCategory(
  category: Pick<ForumCategoryRow, "parent_id" | "is_archived" | "staff_only">,
  viewer: Pick<ForumViewerPermissions, "canCreateStaffTopics">,
): boolean {
  if (!category.parent_id) return false;
  if (category.is_archived) return false;
  if (category.staff_only && !viewer.canCreateStaffTopics) return false;
  return true;
}

/** Categorias onde o membro pode abrir tópicos, agrupadas por área. */
export function getPostableForumCategories(
  categories: ForumCategoryRow[],
  viewer: Pick<ForumViewerPermissions, "canCreateStaffTopics">,
): { area: ForumCategoryRow; forums: ForumCategoryRow[] }[] {
  const { areas, childrenByParent } = sortForumCategories(categories);
  const result: { area: ForumCategoryRow; forums: ForumCategoryRow[] }[] = [];
  for (const area of areas) {
    const forums = (childrenByParent.get(area.id) ?? []).filter((category) => canPostInForumCategory(category, viewer));
    if (forums.length > 0) result.push({ area, forums });
  }
  return result;
}

/** Categorias de destino disponíveis para mover um tópico. */
export function getMovableForumCategories(
  categories: ForumCategoryRow[],
  viewer: Pick<ForumViewerPermissions, "canCreateStaffTopics">,
  currentCategoryId: string,
): { area: ForumCategoryRow; forums: ForumCategoryRow[] }[] {
  return getPostableForumCategories(categories, viewer)
    .map((group) => ({
      area: group.area,
      forums: group.forums.filter((forum) => forum.id !== currentCategoryId),
    }))
    .filter((group) => group.forums.length > 0);
}

/** Normaliza o slug de categoria (vazio → slugify do nome). */
export function normalizeForumCategorySlug(slug: string | null | undefined, name: string): string {
  const explicit = (slug ?? "").trim();
  if (explicit) return explicit;
  return slugify(name) || "forum";
}

export function forumTopicListRowType(row: ForumTopicListRow): ForumTopicType {
  return row.type;
}

import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { AuditTable, type AuditChangeRow, type AuditContextLink, type AuditRow } from "@/components/admin/audit-table";
import { AUDIT_ACTION_LABELS, AUDIT_ENTITIES } from "@/lib/audit";
import { requireSuperAdminPage } from "@/lib/auth/permissions-server";
import { parseIsoDate, toSaoPauloDateString } from "@/lib/format";
import { profileTypeLabel } from "@/lib/profile-labels";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";
import type { ProfileType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Auditoria — Admin Conexão TI" };

const PAGE_SIZE = 50;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ENTITY_LABELS: Record<string, string> = {
  profiles: "Perfis",
  admin_permissions: "Permissões de admin",
  access_keys: "Chaves de acesso",
  groups: "Grupos",
  questions: "Dúvidas",
  support_messages: "Suporte e feedback",
  posts: "Posts",
  projects: "Projetos",
  library_items: "Biblioteca",
  notices: "Avisos",
  calendar_events: "Calendário",
  team_members: "Equipe",
  channels: "Canais",
  forum_topics: "Fórum · Tópicos",
  forum_posts: "Fórum · Mensagens",
  forum_categories: "Fórum · Categorias",
  forum_reports: "Fórum · Denúncias",
  forum_warnings: "Fórum · Advertências",
};

const ENTITY_LINKS: Record<string, { href: string; label: string; icon: string }> = {
  questions: { href: "/admin/perguntas", label: "Ver dúvidas", icon: "bi-patch-question" },
  support_messages: { href: "/admin/suporte", label: "Ver suporte", icon: "bi-life-preserver" },
  posts: { href: "/admin/posts", label: "Ver posts", icon: "bi-file-earmark-richtext" },
  projects: { href: "/admin/projetos", label: "Ver projetos", icon: "bi-diagram-3" },
  library_items: { href: "/admin/biblioteca", label: "Ver biblioteca", icon: "bi-journal-bookmark" },
  notices: { href: "/admin/avisos", label: "Ver avisos", icon: "bi-megaphone" },
  calendar_events: { href: "/admin/calendario", label: "Ver calendário", icon: "bi-calendar3" },
  team_members: { href: "/admin/equipe", label: "Ver equipe", icon: "bi-people" },
  channels: { href: "/admin/canais", label: "Ver canais", icon: "bi-broadcast-pin" },
  forum_topics: { href: "/admin/forum/historico", label: "Ver histórico do fórum", icon: "bi-chat-square-text" },
  forum_posts: { href: "/admin/forum/historico", label: "Ver histórico do fórum", icon: "bi-chat-left-text" },
  forum_categories: { href: "/admin/forum/categorias", label: "Ver categorias", icon: "bi-diagram-3" },
  forum_reports: { href: "/admin/forum/denuncias", label: "Ver denúncias", icon: "bi-flag" },
  forum_warnings: { href: "/admin/forum/advertencias", label: "Ver advertências", icon: "bi-exclamation-triangle" },
};

function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return parseIsoDate(value) !== null;
}

function shiftIsoDate(value: string, days: number): string {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

function buildContextLinks(entity: string, entityId: string | null): AuditContextLink[] {
  const links: AuditContextLink[] = [];
  if (entity === "profiles" && entityId) {
    links.push({ href: `/admin/usuarios?id=${entityId}`, label: "Ver usuário", icon: "bi-person" });
  }
  if (entity === "admin_permissions" && entityId) {
    links.push({ href: `/admin/permissoes?admin=${entityId}`, label: "Ver permissões do admin", icon: "bi-shield-check" });
  }
  if (entity === "access_keys") {
    links.push({ href: "/admin/chaves", label: "Ver chaves", icon: "bi-key" });
  }
  if (entity === "groups") {
    links.push({ href: "/admin/chaves?aba=grupos", label: "Ver grupos", icon: "bi-collection" });
  }
  const generic = ENTITY_LINKS[entity];
  if (generic) links.push(generic);
  return links;
}

export default async function AdminAuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireSuperAdminPage("/admin/auditoria");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

  const rawDe = first(params.de).trim();
  const rawAte = first(params.ate).trim();
  const de = isValidDateString(rawDe) ? rawDe : "";
  const ate = isValidDateString(rawAte) ? rawAte : "";

  const rawAtor = first(params.ator).trim();
  const ator = UUID_RE.test(rawAtor) ? rawAtor : "";

  const acao = first(params.acao).trim().slice(0, 100);

  const rawEntidade = first(params.entidade).trim();
  const entidade = (AUDIT_ENTITIES as readonly string[]).includes(rawEntidade) ? rawEntidade : "";

  const rawEntidadeId = first(params.entidadeId).trim();
  const entidadeId = UUID_RE.test(rawEntidadeId) ? rawEntidadeId : "";

  const parsedPage = Number.parseInt(first(params.pagina), 10);
  const pagina = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  function buildAuditQuery(pageNumber: number) {
    let query = ctx.supabase
      .from("audit_logs")
      .select("id, actor_id, action, entity, entity_id, created_at", { count: "exact" })
      .order("created_at", { ascending: false });
    if (de) query = query.gte("created_at", new Date(`${de}T00:00:00-03:00`).toISOString());
    if (ate) query = query.lte("created_at", new Date(`${ate}T23:59:59.999-03:00`).toISOString());
    if (ator) query = query.eq("actor_id", ator);
    if (acao) query = query.eq("action", acao);
    if (entidade) query = query.eq("entity", entidade);
    if (entidadeId) query = query.eq("entity_id", entidadeId);
    const from = (pageNumber - 1) * PAGE_SIZE;
    return query.range(from, from + PAGE_SIZE - 1);
  }

  const actorOptionsPromise = ctx.supabase
    .from("profiles")
    .select("id, full_name, profile_type")
    .in("profile_type", ["admin", "super_admin"])
    .order("full_name", { ascending: true });

  const firstResult = await buildAuditQuery(pagina);
  const { data: actorOptionsData } = await actorOptionsPromise;

  const logsError = firstResult.error;
  let logData = firstResult.data ?? [];
  const totalCount = firstResult.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  let safePage = pagina;

  if (!logsError && logData.length === 0 && totalCount > 0 && pagina > 1) {
    safePage = Math.min(pagina, totalPages);
    const retry = await buildAuditQuery(safePage);
    logData = retry.data ?? [];
  }

  const logs = logData as {
    id: string;
    actor_id: string | null;
    action: string;
    entity: string;
    entity_id: string | null;
    created_at: string;
  }[];

  const logIds = logs.map((log) => log.id);
  const logActorIds = Array.from(
    new Set(logs.map((log) => log.actor_id).filter((id): id is string => Boolean(id))),
  );

  const changesReq =
    logIds.length > 0
      ? ctx.supabase
          .from("audit_log_changes")
          .select("audit_log_id, field, old_value, new_value")
          .in("audit_log_id", logIds)
      : null;
  const logActorsReq =
    logActorIds.length > 0
      ? ctx.supabase.from("profiles").select("id, full_name, profile_type").in("id", logActorIds)
      : null;
  const [changesRes, logActorsRes] = await Promise.all([changesReq, logActorsReq]);

  const changesByLog = new Map<string, AuditChangeRow[]>();
  for (const change of changesRes?.data ?? []) {
    const list = changesByLog.get(change.audit_log_id) ?? [];
    list.push({
      field: change.field,
      oldValue: change.old_value,
      newValue: change.new_value,
    });
    changesByLog.set(change.audit_log_id, list);
  }

  const logActors = new Map<string, { full_name: string; profile_type: ProfileType }>();
  for (const actor of logActorsRes?.data ?? []) {
    logActors.set(actor.id, { full_name: actor.full_name, profile_type: actor.profile_type as ProfileType });
  }

  const rows: AuditRow[] = logs.map((log) => {
    const actor = log.actor_id ? logActors.get(log.actor_id) : null;
    const changes = changesByLog.get(log.id) ?? [];
    const summary = changes
      .slice(0, 2)
      .map((change) => `${change.field}: ${change.oldValue ?? "—"} → ${change.newValue ?? "—"}`);
    return {
      id: log.id,
      actorId: log.actor_id,
      actorName: log.actor_id ? actor?.full_name ?? "Usuário removido" : "Sistema",
      actorTypeLabel: log.actor_id ? (actor ? profileTypeLabel(actor.profile_type, true) : null) : null,
      action: log.action,
      actionLabel: AUDIT_ACTION_LABELS[log.action] ?? log.action,
      entity: log.entity,
      entityId: log.entity_id,
      createdAt: log.created_at,
      changes,
      summary,
      summaryHasMore: changes.length > 2,
      contextLinks: buildContextLinks(log.entity, log.entity_id),
    };
  });

  const actorOptions = (actorOptionsData ?? []).map((actor) => ({
    id: actor.id,
    label: `${actor.full_name} (${profileTypeLabel(actor.profile_type as ProfileType, true)})`,
  }));

  const today = toSaoPauloDateString(new Date());
  const last7Start = shiftIsoDate(today, -6);

  const baseFilters = {
    ator: ator || null,
    acao: acao || null,
    entidade: entidade || null,
    entidadeId: entidadeId || null,
  };
  const filterParams = {
    de: de || null,
    ate: ate || null,
    ...baseFilters,
  };
  const todayHref = withQuery("/admin/auditoria", { ...baseFilters, de: today, ate: today });
  const last7Href = withQuery("/admin/auditoria", { ...baseFilters, de: last7Start, ate: today });
  const currentHref = withQuery("/admin/auditoria", {
    ...filterParams,
    pagina: safePage > 1 ? safePage : null,
  });

  function pageHref(target: number): string {
    return withQuery("/admin/auditoria", {
      ...filterParams,
      pagina: target > 1 ? String(target) : null,
    });
  }

  const actionOptions = Object.entries(AUDIT_ACTION_LABELS);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Sistema"
        title="Auditoria"
        description="Ações privilegiadas registradas no sistema: quem fez o quê, quando e o antes/depois. Tela somente leitura; registros não podem ser editados nem excluídos pela interface."
      />

      <form
        method="get"
        action="/admin/auditoria"
        className="ct-card ct-card-pad flex flex-col gap-3"
        aria-label="Filtros de auditoria"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div>
            <label htmlFor="audit-de" className="ct-label">
              De
            </label>
            <input id="audit-de" name="de" type="date" defaultValue={de} className="ct-input" />
          </div>
          <div>
            <label htmlFor="audit-ate" className="ct-label">
              Até
            </label>
            <input id="audit-ate" name="ate" type="date" defaultValue={ate} className="ct-input" />
          </div>
          <div>
            <label htmlFor="audit-ator" className="ct-label">
              Ator
            </label>
            <select id="audit-ator" name="ator" defaultValue={ator} className="ct-select">
              <option value="">Todos</option>
              {actorOptions.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-acao" className="ct-label">
              Ação
            </label>
            <select id="audit-acao" name="acao" defaultValue={acao} className="ct-select">
              <option value="">Todas</option>
              {actionOptions.map(([code, label]) => (
                <option key={code} value={code}>
                  {label} ({code})
                </option>
              ))}
              {acao && !AUDIT_ACTION_LABELS[acao] ? (
                <option value={acao}>{acao}</option>
              ) : null}
            </select>
          </div>
          <div>
            <label htmlFor="audit-entidade" className="ct-label">
              Entidade
            </label>
            <select id="audit-entidade" name="entidade" defaultValue={entidade} className="ct-select">
              <option value="">Todas</option>
              {AUDIT_ENTITIES.map((entity) => (
                <option key={entity} value={entity}>
                  {ENTITY_LABELS[entity] ?? entity} ({entity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-entidade-id" className="ct-label">
              ID da entidade
            </label>
            <input
              id="audit-entidade-id"
              name="entidadeId"
              type="text"
              defaultValue={entidadeId}
              className="ct-input font-code text-xs"
              placeholder="UUID exato"
              spellCheck={false}
              autoComplete="off"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-cta-primary btn-sm">
            <i className="bi bi-funnel" aria-hidden="true" /> Aplicar filtros
          </button>
          <a href="/admin/auditoria" className="btn-ghost btn-sm">
            <i className="bi bi-x-circle" aria-hidden="true" /> Limpar filtros
          </a>
          <span className="mx-1 hidden h-4 w-px bg-[var(--border-subtle)] sm:inline-block" aria-hidden="true" />
          <a href={todayHref} className="btn-ghost btn-sm">
            <i className="bi bi-calendar-day" aria-hidden="true" /> Hoje
          </a>
          <a href={last7Href} className="btn-ghost btn-sm">
            <i className="bi bi-calendar-week" aria-hidden="true" /> Últimos 7 dias
          </a>
          <span className="ml-auto text-xs text-[var(--text-subtle)]">
            Datas no fuso America/Sao_Paulo (UTC-03:00).
          </span>
        </div>
      </form>

      {logsError ? (
        <div className="ct-alert ct-alert-error flex flex-wrap items-center justify-between gap-2" role="alert">
          <span className="flex items-start gap-2">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>Não foi possível carregar os registros de auditoria agora.</span>
          </span>
          <a href={currentHref} className="btn-ghost btn-sm">
            <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Tentar novamente
          </a>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-subtle)]">
              {totalCount === 0
                ? "Nenhum registro encontrado"
                : totalCount === 1
                  ? "1 registro encontrado"
                  : `${totalCount} registros encontrados`}
              {totalCount > 0 ? ` · Página ${safePage} de ${totalPages}` : ""}
            </p>
            <p className="text-xs text-[var(--text-subtle)]">Ordenado do mais recente para o mais antigo · {PAGE_SIZE} por página</p>
          </div>

          <AuditTable rows={rows} />

          {totalPages > 1 ? (
            <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Paginação da auditoria">
              <p className="text-xs text-[var(--text-subtle)]">
                Página {safePage} de {totalPages}
              </p>
              <div className="flex items-center gap-2">
                {safePage > 1 ? (
                  <a href={pageHref(safePage - 1)} className="btn-ghost btn-sm">
                    <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
                  </a>
                ) : (
                  <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                    <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
                  </span>
                )}
                {safePage < totalPages ? (
                  <a href={pageHref(safePage + 1)} className="btn-ghost btn-sm">
                    Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                    Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
                  </span>
                )}
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { AdminEmptyState } from "@/components/admin/admin-ui";
import { CALENDAR_TYPES } from "@/lib/calendar-types";
import { canAccessModule, canPerform, hasAnyModule, MODULES } from "@/lib/auth/permissions";
import { getAdminContext } from "@/lib/auth/permissions-server";
import { AUDIT_ACTION_LABELS } from "@/lib/audit";
import { formatDateBR, formatDateTimeBR, formatTime, toSaoPauloDateString } from "@/lib/format";
import { profileTypeLabel } from "@/lib/profile-labels";
import { PRIVATE_METADATA } from "@/lib/seo";
import type { AdminModule, CalendarEventType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Painel administrativo — Conexão TI" };

/** Contagem isolada: falha em uma consulta nunca derruba o bloco inteiro. */
async function safeCount(fn: () => PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  try {
    const { count, error } = await fn();
    if (error) return null;
    return count ?? 0;
  } catch {
    return null;
  }
}

interface SummaryCard {
  label: string;
  value: string;
  detail?: string;
  href: string;
  icon: string;
  warn?: boolean;
}

interface PendingItem {
  label: string;
  count: number;
  href: string;
  icon: string;
}

const SHORTCUTS: { module: AdminModule; label: string; href: string; icon: string }[] = [
  { module: "posts", label: "+ Post", href: "/admin/posts?novo=1", icon: "bi-file-earmark-plus" },
  { module: "calendar", label: "+ Evento", href: "/admin/calendario?novo=1", icon: "bi-calendar-plus" },
  { module: "notices", label: "+ Aviso", href: "/admin/avisos?novo=1", icon: "bi-megaphone" },
  { module: "courses", label: "+ Curso", href: "/admin/cursos?novo=1", icon: "bi-mortarboard" },
  {
    module: "complementary_courses",
    label: "+ Curso complementar",
    href: "/admin/cursos-complementares?novo=1",
    icon: "bi-laptop",
  },
  { module: "library", label: "+ Item da biblioteca", href: "/admin/biblioteca?novo=1", icon: "bi-journal-plus" },
  { module: "team_members", label: "+ Membro da equipe", href: "/admin/equipe?novo=1", icon: "bi-person-plus" },
  { module: "channels", label: "+ Canal", href: "/admin/canais?novo=1", icon: "bi-broadcast" },
  { module: "questions", label: "+ Pergunta", href: "/admin/perguntas?novo=1", icon: "bi-patch-plus" },
];

interface UpcomingEventRow {
  id: string;
  title: string;
  event_type: CalendarEventType;
  event_date: string;
  start_time: string | null;
  subject: string | null;
}

interface AuditRow {
  id: string;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
  actor_id: string | null;
}

export default async function AdminHomePage() {
  const ctx = await getAdminContext("/admin");
  const { profile, permissions, isSuperAdmin, supabase } = ctx;
  const today = toSaoPauloDateString();
  const nowIso = new Date().toISOString();

  const canRead = (module: AdminModule) => canAccessModule(profile.profileType, permissions, module);
  const hasModules = hasAnyModule(profile.profileType, permissions);

  /* ------------------------------ Pendências ------------------------------ */
  let pendingAdmins: number | null = null;
  let pendingQuestions: number | null = null;
  let pendingSupport: number | null = null;
  let draftPosts: number | null = null;

  if (isSuperAdmin) {
    pendingAdmins = await safeCount(() =>
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("profile_type", "admin")
        .eq("status", "pendente"),
    );
  }
  if (canRead("questions")) {
    pendingQuestions = await safeCount(() =>
      supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "admins")
        .is("answer", null),
    );
  }
  if (canRead("support")) {
    pendingSupport = await safeCount(() =>
      supabase
        .from("support_messages")
        .select("id", { count: "exact", head: true })
        .in("status", ["aberto", "em_analise"]),
    );
  }
  if (canRead("posts")) {
    draftPosts = await safeCount(() =>
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .is("published_at", null)
        .is("deleted_at", null),
    );
  }

  const pending: PendingItem[] = [];
  if (isSuperAdmin && pendingAdmins && pendingAdmins > 0) {
    pending.push({
      label: `${pendingAdmins} ${pendingAdmins === 1 ? "administrador aguardando aprovação" : "administradores aguardando aprovação"}`,
      count: pendingAdmins,
      href: "/admin/usuarios?status=pendente&perfil=admin",
      icon: "bi-person-check",
    });
  }
  if (pendingQuestions && pendingQuestions > 0) {
    pending.push({
      label: `${pendingQuestions} ${pendingQuestions === 1 ? "pergunta aguardando resposta" : "perguntas aguardando resposta"}`,
      count: pendingQuestions,
      href: "/admin/perguntas?filtro=sem-resposta",
      icon: "bi-patch-question",
    });
  }
  if (pendingSupport && pendingSupport > 0) {
    pending.push({
      label: `${pendingSupport} ${pendingSupport === 1 ? "mensagem de suporte aguardando atendimento" : "mensagens de suporte aguardando atendimento"}`,
      count: pendingSupport,
      href: "/admin/suporte",
      icon: "bi-life-preserver",
    });
  }
  if (draftPosts && draftPosts > 0) {
    pending.push({
      label: `${draftPosts} ${draftPosts === 1 ? "rascunho de post" : "rascunhos de posts"}`,
      count: draftPosts,
      href: "/admin/posts?status=rascunho",
      icon: "bi-file-earmark-text",
    });
  }

  /* -------------------------------- Resumo -------------------------------- */
  const cards: SummaryCard[] = [];

  if (canRead("posts")) {
    const active = await safeCount(() =>
      supabase.from("posts").select("id", { count: "exact", head: true }).is("deleted_at", null),
    );
    if (active !== null) {
      cards.push({
        label: "Posts ativos",
        value: `${active}/50`,
        detail: active >= 45 ? "Perto do limite de 50 posts ativos" : "Limite de 50 posts ativos",
        href: "/admin/posts",
        icon: "bi-file-earmark-richtext",
        warn: active >= 45,
      });
    }
  }
  if (canRead("projects")) {
    const active = await safeCount(() =>
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null)
        .neq("status", "arquivado"),
    );
    if (active !== null) {
      cards.push({
        label: "Projetos ativos",
        value: String(active),
        detail: "Visíveis na comunidade",
        href: "/admin/projetos",
        icon: "bi-diagram-3",
      });
    }
  }
  if (canRead("courses")) {
    const count = await safeCount(() =>
      supabase.from("courses").select("id", { count: "exact", head: true }),
    );
    if (count !== null) {
      cards.push({
        label: "Cursos",
        value: String(count),
        detail: "Guia de graduação",
        href: "/admin/cursos",
        icon: "bi-mortarboard",
      });
    }
  }
  if (canRead("complementary_courses")) {
    const active = await safeCount(() =>
      supabase
        .from("complementary_courses")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
    );
    if (active !== null) {
      cards.push({
        label: "Cursos complementares ativos",
        value: String(active),
        detail: "Curadoria de cursos livres",
        href: "/admin/cursos-complementares",
        icon: "bi-laptop",
      });
    }
  }
  if (canRead("library")) {
    const [items, files] = await Promise.all([
      safeCount(() => supabase.from("library_items").select("id", { count: "exact", head: true })),
      safeCount(() => supabase.from("library_files").select("id", { count: "exact", head: true })),
    ]);
    if (items !== null) {
      cards.push({
        label: "Biblioteca",
        value: String(items),
        detail: files === null ? "itens cadastrados" : `${items === 1 ? "item" : "itens"} · ${files} ${files === 1 ? "arquivo" : "arquivos"}`,
        href: "/admin/biblioteca",
        icon: "bi-journal-bookmark",
      });
    }
  }
  if (canRead("calendar")) {
    const upcoming = await safeCount(() =>
      supabase
        .from("calendar_events")
        .select("id", { count: "exact", head: true })
        .gte("event_date", today),
    );
    if (upcoming !== null) {
      cards.push({
        label: "Próximos eventos",
        value: String(upcoming),
        detail: "A partir de hoje",
        href: "/admin/calendario",
        icon: "bi-calendar3",
      });
    }
  }
  if (canRead("notices")) {
    const active = await safeCount(() =>
      supabase
        .from("notices")
        .select("id", { count: "exact", head: true })
        .gt("expires_at", nowIso),
    );
    if (active !== null) {
      cards.push({
        label: "Avisos ativos",
        value: String(active),
        detail: "Dentro da validade (TTL)",
        href: "/admin/avisos",
        icon: "bi-megaphone",
      });
    }
  }
  if (canRead("questions")) {
    const published = await safeCount(() =>
      supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public"),
    );
    if (published !== null) {
      cards.push({
        label: "Perguntas publicadas",
        value: String(published),
        detail: "Visíveis no FAQ público",
        href: "/admin/perguntas",
        icon: "bi-patch-question",
      });
    }
  }
  if (canRead("support")) {
    const open = await safeCount(() =>
      supabase
        .from("support_messages")
        .select("id", { count: "exact", head: true })
        .in("status", ["aberto", "em_analise"]),
    );
    if (open !== null) {
      cards.push({
        label: "Suporte em aberto",
        value: String(open),
        detail: "Aguardando atendimento",
        href: "/admin/suporte",
        icon: "bi-life-preserver",
      });
    }
  }
  if (canRead("forum")) {
    const open = await safeCount(() =>
      supabase
        .from("forum_reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "aberta"),
    );
    if (open !== null) {
      cards.push({
        label: "Denúncias abertas",
        value: String(open),
        detail: "Fórum · aguardando análise",
        href: "/admin/forum/denuncias",
        icon: "bi-flag",
      });
    }
  }
  if (canRead("team_members")) {
    const active = await safeCount(() =>
      supabase
        .from("team_members")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
    );
    if (active !== null) {
      cards.push({
        label: "Equipe ativa",
        value: String(active),
        detail: "Membros em /adms",
        href: "/admin/equipe",
        icon: "bi-people",
      });
    }
  }
  if (canRead("channels")) {
    const active = await safeCount(() =>
      supabase
        .from("social_channels")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
    );
    if (active !== null) {
      cards.push({
        label: "Canais ativos",
        value: String(active),
        detail: "Exibidos na home",
        href: "/admin/canais",
        icon: "bi-broadcast-pin",
      });
    }
  }

  /* ------------------------ Sistema (Super Admin) ------------------------- */
  let system: {
    users: { active: number | null; pending: number | null; inactive: number | null };
    admins: { active: number | null; pending: number | null };
    activeKeys: number | null;
    groups: number | null;
    audits: { id: string; action: string; entity: string; created_at: string; actorName: string | null }[];
  } | null = null;

  if (isSuperAdmin) {
    const [usersActive, usersPending, usersInactive, adminsActive, adminsPending, activeKeys, groups, auditRows] =
      await Promise.all([
        safeCount(() =>
          supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "ativo"),
        ),
        safeCount(() =>
          supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pendente"),
        ),
        safeCount(() =>
          supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "inativo"),
        ),
        safeCount(() =>
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("profile_type", "admin")
            .eq("status", "ativo"),
        ),
        safeCount(() =>
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("profile_type", "admin")
            .eq("status", "pendente"),
        ),
        safeCount(() =>
          supabase
            .from("access_keys")
            .select("id", { count: "exact", head: true })
            .is("revoked_at", null)
            .gt("expires_at", nowIso),
        ),
        safeCount(() => supabase.from("groups").select("id", { count: "exact", head: true })),
        (async (): Promise<{ data: AuditRow[] | null; error: unknown }> => {
          try {
            const result = await supabase
              .from("audit_logs")
              .select("id, action, entity, entity_id, created_at, actor_id")
              .order("created_at", { ascending: false })
              .limit(5);
            return { data: (result.data ?? []) as AuditRow[], error: result.error };
          } catch (error) {
            return { data: null, error };
          }
        })(),
      ]);

    let audits: { id: string; action: string; entity: string; created_at: string; actorName: string | null }[] = [];
    if (auditRows.data && auditRows.data.length > 0) {
      const actorIds = Array.from(
        new Set(auditRows.data.map((row) => row.actor_id).filter((id): id is string => Boolean(id))),
      );
      const names = new Map<string, string>();
      if (actorIds.length > 0) {
        try {
          const { data: actors } = await supabase.from("profiles").select("id, full_name").in("id", actorIds);
          for (const actor of actors ?? []) names.set(actor.id, actor.full_name);
        } catch {
          // Sem nomes: mostra "Sistema".
        }
      }
      audits = auditRows.data.map((row) => ({
        id: row.id,
        action: row.action,
        entity: row.entity,
        created_at: row.created_at,
        actorName: row.actor_id ? names.get(row.actor_id) ?? "Usuário" : null,
      }));
    }

    system = {
      users: { active: usersActive, pending: usersPending, inactive: usersInactive },
      admins: { active: adminsActive, pending: adminsPending },
      activeKeys,
      groups,
      audits,
    };
  }

  /* --------------------------- Próximos eventos --------------------------- */
  let upcomingEvents: UpcomingEventRow[] = [];
  if (canRead("calendar")) {
    try {
      const { data } = await supabase
        .from("calendar_events")
        .select("id, title, event_type, event_date, start_time, subject")
        .gte("event_date", today)
        .order("event_date", { ascending: true })
        .order("start_time", { ascending: true, nullsFirst: true })
        .limit(3);
      upcomingEvents = (data ?? []) as UpcomingEventRow[];
    } catch {
      upcomingEvents = [];
    }
  }

  const shortcuts = SHORTCUTS.filter((item) => canPerform(profile.profileType, permissions, item.module, "create"));

  const firstName = profile.fullName.split(/\s+/)[0] || profile.fullName;

  if (!hasModules) {
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-eyebrow">
              <span className="section-eyebrow__num">{"//"}</span> Painel administrativo
            </p>
            <h1 className="page-title mt-2">Olá, {firstName}</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Perfil: <span className="pill pill-alt">{profileTypeLabel(profile.profileType)}</span>
            </p>
          </div>
          <Link href="/inicio" className="btn-ghost btn-sm">
            <i className="bi bi-person" aria-hidden="true" /> Minha área
          </Link>
        </header>
        <AdminEmptyState
          icon="bi-shield-lock"
          title="Seu acesso ainda não tem módulos liberados."
          description="Peça ao Super Admin para configurar suas permissões."
          action={
            <Link href="/inicio" className="btn-cta-secondary btn-sm">
              <i className="bi bi-person" aria-hidden="true" /> Minha área
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Painel administrativo
          </p>
          <h1 className="page-title mt-2">Olá, {firstName}</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Perfil: <span className="pill pill-alt">{profileTypeLabel(profile.profileType)}</span>
          </p>
        </div>
        <Link href="/inicio" className="btn-ghost btn-sm">
          <i className="bi bi-person" aria-hidden="true" /> Minha área
        </Link>
      </header>

      {pending.length > 0 ? (
        <section className="mt-6" aria-labelledby="admin-pending-title">
          <div className="ct-card ct-card-pad border-amber-400/30 bg-amber-400/[0.04]">
            <p className="section-eyebrow">
              <span className="section-eyebrow__num">!</span> A fazer
            </p>
            <h2 id="admin-pending-title" className="mt-1.5 font-title text-base font-bold text-white">
              Pendências aguardando você
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {pending.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-[#0e121b] px-3.5 py-2.5 text-sm text-white transition hover:border-amber-300/50"
                  >
                    <span className="flex items-center gap-2.5">
                      <i className={`bi ${item.icon} text-amber-300`} aria-hidden="true" />
                      {item.label}
                    </span>
                    <i className="bi bi-chevron-right text-xs text-[var(--text-subtle)]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {cards.length > 0 ? (
        <section className="mt-6" aria-labelledby="admin-summary-title">
          <h2 id="admin-summary-title" className="font-title text-lg font-bold text-white">
            Resumo
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cards.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="ct-card ct-card-pad ct-card-hover flex flex-col gap-1"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">
                    {card.label}
                  </span>
                  <i
                    className={`bi ${card.icon} ${card.warn ? "text-amber-300" : "text-[var(--brand-primary)]"}`}
                    aria-hidden="true"
                  />
                </span>
                <span className="font-title text-2xl font-extrabold text-white">{card.value}</span>
                {card.detail ? (
                  <span className={`text-xs ${card.warn ? "text-amber-300" : "text-[var(--text-muted)]"}`}>
                    {card.warn ? (
                      <i className="bi bi-exclamation-triangle mr-1" aria-hidden="true" />
                    ) : null}
                    {card.detail}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {isSuperAdmin && system ? (
        <section className="mt-6" aria-labelledby="admin-system-title">
          <div className="ct-card ct-card-pad">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="section-eyebrow">Sistema</p>
                <h2 id="admin-system-title" className="mt-1 font-title text-base font-bold text-white">
                  Visão geral do Super Admin
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Link href="/admin/usuarios" className="btn-cta-secondary btn-sm">
                  Usuários
                </Link>
                <Link href="/admin/permissoes" className="btn-cta-secondary btn-sm">
                  Permissões
                </Link>
                <Link href="/admin/chaves" className="btn-cta-secondary btn-sm">
                  Chaves
                </Link>
                <Link href="/admin/chaves?aba=grupos" className="btn-cta-secondary btn-sm">
                  Grupos
                </Link>
                <Link href="/admin/auditoria" className="btn-ghost btn-sm">
                  Abrir auditoria
                </Link>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">Usuários</p>
                <p className="mt-1 text-sm text-white">
                  {system.users.active ?? "—"} ativos · {system.users.pending ?? "—"} pendentes ·{" "}
                  {system.users.inactive ?? "—"} inativos
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                  Administradores
                </p>
                <p className="mt-1 text-sm text-white">
                  {system.admins.active ?? "—"} ativos · {system.admins.pending ?? "—"} pendentes
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                  Chaves ativas
                </p>
                <p className="mt-1 text-sm text-white">{system.activeKeys ?? "—"}</p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">Grupos</p>
                <p className="mt-1 text-sm text-white">{system.groups ?? "—"}</p>
              </div>
            </div>

            {system.audits.length > 0 ? (
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
                <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                  Últimos registros de auditoria
                </p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {system.audits.map((audit) => (
                    <li key={audit.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-code text-[var(--text-subtle)]">
                        {formatDateTimeBR(audit.created_at)}
                      </span>
                      <span className="text-[var(--text-muted)]">{audit.actorName ?? "Sistema"}</span>
                      <span className="text-white">{AUDIT_ACTION_LABELS[audit.action] ?? audit.action}</span>
                      <span className="pill">{audit.entity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {canRead("calendar") && upcomingEvents.length > 0 ? (
        <section className="mt-6" aria-labelledby="admin-events-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="admin-events-title" className="font-title text-lg font-bold text-white">
              Próximos eventos
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <Link href="/admin/calendario" className="btn-cta-secondary btn-sm">
                Gerenciar calendário
              </Link>
              <Link href="/inicio/calendario" className="btn-ghost btn-sm">
                Ver meu calendário
              </Link>
            </div>
          </div>
          <ul className="mt-3 grid gap-3 md:grid-cols-3">
            {upcomingEvents.map((event) => {
              const meta = CALENDAR_TYPES[event.event_type] ?? CALENDAR_TYPES.outro;
              return (
                <li key={event.id} className="ct-card ct-card-pad border-l-4 border-l-amber-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-alt">
                      <i className={`bi ${meta.icon}`} aria-hidden="true" /> {meta.label}
                    </span>
                    <span className="font-code text-[0.7rem] text-[var(--text-subtle)]">
                      {formatDateBR(event.event_date)}
                      {event.start_time ? ` · ${formatTime(event.start_time)}` : " · Dia inteiro"}
                    </span>
                  </div>
                  <p className="mt-2 font-title text-[0.98rem] font-bold leading-snug text-white">{event.title}</p>
                  {event.subject ? (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      <i className="bi bi-book" aria-hidden="true" /> {event.subject}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {shortcuts.length > 0 ? (
        <section className="mt-6" aria-labelledby="admin-shortcuts-title">
          <h2 id="admin-shortcuts-title" className="font-title text-lg font-bold text-white">
            Atalhos de criação
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {shortcuts.map((item) => (
              <Link key={item.module} href={item.href} className="btn-cta-secondary btn-sm">
                <i className={`bi ${item.icon}`} aria-hidden="true" /> {item.label.replace(/^\+\s*/, "")}
              </Link>
            ))}
          </div>
          <p className="mt-2 text-xs text-[var(--text-subtle)]">
            Os atalhos abrem o formulário inline já aberto no módulo correspondente (ex.:{" "}
            {MODULES[shortcuts[0].module].href}).
          </p>
        </section>
      ) : null}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ForumPanel, ForumTopicTable } from "@/components/forum/forum-ui";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  getForumAuthors,
  getForumCategories,
  getForumGlobalStats,
  getForumIndexStats,
  getForumStorageStatus,
  getForumTopics,
  getForumViewerPermissions,
  getUnreadForumNotificationsCount,
  sortForumCategories,
} from "@/lib/data/forum";
import { formatDateTimeBR } from "@/lib/format";
import {
  FORUM_BASE,
  forumCategoryHref,
  forumMemberHref,
  forumTopicHref,
} from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";
import { truncate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Fórum — Conexão TI",
};

export default async function ForumIndexPage() {
  const profile = await requireActiveProfileOrRedirect(FORUM_BASE);
  const [{ viewer }, categories, indexStats, globalStats, storage, recentTopics, unreadCount] = await Promise.all([
    getForumViewerPermissions(profile),
    getForumCategories(),
    getForumIndexStats(),
    getForumGlobalStats(),
    getForumStorageStatus(),
    getForumTopics({ sort: "recentes", page: 1, size: 10 }),
    getUnreadForumNotificationsCount(profile.id),
  ]);

  const statsByCategory = new Map(indexStats.map((row) => [row.category_id, row]));
  const { areas, childrenByParent } = sortForumCategories(categories);

  const lastPostAuthorIds: (string | null)[] = [];
  for (const category of categories) {
    const row = statsByCategory.get(category.id);
    if (row?.last_post_author_id) lastPostAuthorIds.push(row.last_post_author_id);
  }
  for (const topic of recentTopics.items) {
    lastPostAuthorIds.push(topic.author_id, topic.last_post_author_id);
  }
  const authors = await getForumAuthors(lastPostAuthorIds);

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Comunidade
          </p>
          <h1 className="page-title mt-2">Fórum</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            Espaço dos membros para tirar dúvidas, compartilhar materiais, apresentar projetos e conversar sobre
            tecnologia, vida acadêmica e carreira. Participe com respeito e siga as regras de cada fórum.
          </p>
        </header>
        <div className="forum-hero__actions">
          <Link href={`${FORUM_BASE}/novo`} className="forum-btn">
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo tópico
          </Link>
          <Link href={`${FORUM_BASE}/pesquisa`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-search" aria-hidden="true" /> Buscar tópicos
          </Link>
          <Link href={`${FORUM_BASE}/membros`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-people" aria-hidden="true" /> Membros
          </Link>
          <Link href={`${FORUM_BASE}/notificacoes`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-bell" aria-hidden="true" /> Notificações
            {unreadCount > 0 ? (
              <span className="forum-badge" aria-label={`${unreadCount} não lidas`}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <Link href={`${FORUM_BASE}/perfil`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-person-gear" aria-hidden="true" /> Perfil do fórum
          </Link>
        </div>
      </div>

      {storage?.is_blocked ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            As publicações do fórum estão temporariamente pausadas porque o banco de dados atingiu o limite de
            armazenamento. A leitura continua disponível; nenhum conteúdo foi apagado.
          </span>
        </div>
      ) : storage?.is_warning && viewer.isForumStaff ? (
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="status">
          <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
          <span className="flex-1">
            O banco de dados do fórum está em {storage.percent}% do limite de 400 MB. Acima de 80% pode ser necessário
            revisar tópicos antigos ou aumentar o plano.
          </span>
          <Link href="/admin/forum" className="btn-ghost btn-sm shrink-0">
            Ver painel
          </Link>
        </div>
      ) : null}

      <div className="forum-toolbar forum-toolbar--between">
        <div className="forum-toolbar">
          <Link href={`${FORUM_BASE}/pesquisa?lista=meus`} className="forum-tool">
            <i className="bi bi-person-lines-fill" aria-hidden="true" /> Meus tópicos
          </Link>
          <Link href={`${FORUM_BASE}/pesquisa?lista=favoritos`} className="forum-tool">
            <i className="bi bi-star" aria-hidden="true" /> Favoritos
          </Link>
          <Link href={`${FORUM_BASE}/pesquisa?lista=acompanhados`} className="forum-tool">
            <i className="bi bi-bell" aria-hidden="true" /> Acompanhados
          </Link>
        </div>
        <span className="forum-table__muted">
          {globalStats.topics === 1 ? "1 tópico" : `${globalStats.topics} tópicos`} ·{" "}
          {globalStats.posts === 1 ? "1 mensagem" : `${globalStats.posts} mensagens`} ·{" "}
          {globalStats.members === 1 ? "1 membro" : `${globalStats.members} membros`}
        </span>
      </div>

      {areas.length === 0 ? (
        <ForumPanel title="Fóruns da comunidade">
          <p className="forum-table__empty">
            Nenhuma categoria do fórum foi configurada ainda. Peça ao Super Admin para aplicar a seed do fórum no
            Supabase.
          </p>
        </ForumPanel>
      ) : (
        areas.map((area) => {
          const forums = childrenByParent.get(area.id) ?? [];
          let areaTopics = 0;
          let areaPosts = 0;
          for (const forum of forums) {
            const row = statsByCategory.get(forum.id);
            areaTopics += row?.topic_count ?? 0;
            areaPosts += row?.post_count ?? 0;
          }
          return (
            <section key={area.id} className="forum-panel" aria-labelledby={`forum-area-${area.id}`}>
              <div className="forum-panel__head">
                <h2 id={`forum-area-${area.id}`}>{area.name}</h2>
                <small>
                  {forums.length} {forums.length === 1 ? "fórum" : "fóruns"} · {areaTopics}{" "}
                  {areaTopics === 1 ? "tópico" : "tópicos"} · {areaPosts} {areaPosts === 1 ? "mensagem" : "mensagens"}
                </small>
              </div>
              {forums.length === 0 ? (
                <p className="forum-table__empty">Nenhum subfórum disponível nesta área.</p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {forums.map((forum) => {
                    const row = statsByCategory.get(forum.id);
                    const topicCount = row?.topic_count ?? 0;
                    const postCount = row?.post_count ?? 0;
                    const lastAuthor = row?.last_post_author_id
                      ? authors.get(row.last_post_author_id) ?? null
                      : null;
                    return (
                      <li
                        key={forum.id}
                        className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="forum-topic-title">
                            <i className="bi bi-chat-left-text text-[var(--brand-primary)]" aria-hidden="true" />
                            <h3 className="font-title text-[0.95rem] font-bold leading-snug">
                              <Link href={forumCategoryHref(forum.slug)}>{forum.name}</Link>
                            </h3>
                            {forum.staff_only ? (
                              <span className="forum-badge forum-badge--announcement" title="Somente a equipe abre tópicos">
                                <i className="bi bi-shield-lock-fill" aria-hidden="true" /> Só equipe
                              </span>
                            ) : null}
                            {forum.is_archived ? (
                              <span className="forum-badge forum-badge--locked" title="Fórum arquivado (somente leitura)">
                                <i className="bi bi-archive-fill" aria-hidden="true" /> Arquivado
                              </span>
                            ) : null}
                            {forum.is_hidden ? (
                              <span className="forum-badge forum-badge--hidden" title="Visível apenas para a equipe do fórum">
                                <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculto
                              </span>
                            ) : null}
                          </div>
                          {forum.description ? (
                            <p className="forum-table__muted mt-0.5 max-w-2xl">{forum.description}</p>
                          ) : null}
                        </div>
                        <div className="shrink-0 text-left sm:max-w-[280px] sm:text-right">
                          <p className="forum-table__muted">
                            {topicCount} {topicCount === 1 ? "tópico" : "tópicos"} · {postCount}{" "}
                            {postCount === 1 ? "mensagem" : "mensagens"}
                          </p>
                          {row?.last_post_topic_id && row.last_post_created_at ? (
                            <p className="forum-table__muted mt-0.5">
                              Última:{" "}
                              <Link
                                href={forumTopicHref(row.last_post_topic_id, row.last_post_id)}
                                className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                              >
                                {truncate(row.last_post_title ?? "Tópico", 42)}
                              </Link>
                              {lastAuthor ? (
                                <>
                                  {" "}
                                  por{" "}
                                  <Link
                                    href={forumMemberHref(lastAuthor.id)}
                                    className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                                  >
                                    {lastAuthor.full_name}
                                  </Link>
                                </>
                              ) : null}
                              {" · "}
                              {formatDateTimeBR(row.last_post_created_at)}
                            </p>
                          ) : (
                            <p className="forum-table__muted mt-0.5">Nenhum tópico ainda</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })
      )}

      <ForumPanel
        title="Tópicos recentes"
        aside={
          <Link href={`${FORUM_BASE}/pesquisa`} className="text-[var(--brand-primary)] hover:underline">
            Ver todos
          </Link>
        }
      >
        <ForumTopicTable
          items={recentTopics.items}
          authors={authors}
          showCategory
          empty="Nenhum tópico publicado ainda. Seja a primeira pessoa a abrir uma conversa!"
        />
      </ForumPanel>

      <section className="forum-panel" aria-label="Estatísticas do fórum">
        <div className="forum-stats-line">
          <span>
            <strong>{globalStats.topics}</strong> {globalStats.topics === 1 ? "tópico" : "tópicos"}
          </span>
          <span>
            <strong>{globalStats.posts}</strong> {globalStats.posts === 1 ? "mensagem" : "mensagens"}
          </span>
          <span>
            <strong>{globalStats.members}</strong> {globalStats.members === 1 ? "membro" : "membros"}
          </span>
          {globalStats.newest_member_id && globalStats.newest_member_name ? (
            <span>
              Membro mais recente:{" "}
              <Link
                href={forumMemberHref(globalStats.newest_member_id)}
                className="text-[var(--brand-primary)] hover:underline"
              >
                {globalStats.newest_member_name}
              </Link>
            </span>
          ) : null}
        </div>
      </section>
    </div>
  );
}

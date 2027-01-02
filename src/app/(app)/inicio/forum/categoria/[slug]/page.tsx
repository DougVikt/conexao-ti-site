import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForumBreadcrumbs, ForumPager, ForumPanel, ForumTopicTable } from "@/components/forum/forum-ui";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  canPostInForumCategory,
  getForumAuthors,
  getForumCategories,
  getForumIndexStats,
  getForumStorageStatus,
  getForumTopics,
  getForumViewerPermissions,
  sortForumCategories,
} from "@/lib/data/forum";
import { formatDateTimeBR } from "@/lib/format";
import {
  FORUM_BASE,
  FORUM_FILTERS,
  FORUM_SORTS,
  FORUM_TOPICS_PER_PAGE,
  FORUM_TOPIC_TYPES,
  FORUM_TOPIC_TYPE_LABELS,
  forumCategoryHref,
  isForumFilter,
  isForumSort,
  isForumTopicType,
} from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Fórum — Conexão TI",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ForumCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/categoria/${slug}`);

  const [{ viewer }, categories] = await Promise.all([getForumViewerPermissions(profile), getForumCategories()]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();

  const parent = category.parent_id ? categories.find((item) => item.id === category.parent_id) ?? null : null;
  const isArea = category.parent_id === null;
  const children = isArea
    ? sortForumCategories(categories).childrenByParent.get(category.id) ?? []
    : [];

  const q = first(query.q).trim().slice(0, 100);
  const rawTipo = first(query.tipo);
  const tipo = isForumTopicType(rawTipo) ? rawTipo : "";
  const rawFiltro = first(query.filtro);
  const filtro = isForumFilter(rawFiltro) ? rawFiltro : "";
  const rawOrdem = first(query.ordem);
  const ordem = isForumSort(rawOrdem) ? rawOrdem : "recentes";
  const tag = first(query.tag).trim().toLowerCase().slice(0, 30);
  const parsedPage = Number.parseInt(first(query.pagina), 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const [topicsResult, storage, indexStats] = await Promise.all([
    getForumTopics({
      categoryId: category.id,
      search: q || null,
      filter: filtro || null,
      type: tipo || null,
      tag: tag || null,
      sort: ordem,
      page,
      size: FORUM_TOPICS_PER_PAGE,
      pinnedFirst: !isArea,
    }),
    getForumStorageStatus(),
    isArea ? getForumIndexStats() : Promise.resolve([]),
  ]);

  const authors = await getForumAuthors(
    topicsResult.items.flatMap((topic) => [topic.author_id, topic.last_post_author_id]),
  );

  const statsByCategory = new Map(indexStats.map((row) => [row.category_id, row]));
  const canPost = canPostInForumCategory(category, viewer) && !storage?.is_blocked;
  const hasFilters = Boolean(q || tipo || filtro || tag || ordem !== "recentes");
  const basePath = forumCategoryHref(category.slug);
  const pagerQuery = {
    q: q || null,
    tipo: tipo || null,
    filtro: filtro || null,
    tag: tag || null,
    ordem: ordem !== "recentes" ? ordem : null,
  };

  const breadcrumbs: { label: string; href?: string }[] = [];
  if (parent) breadcrumbs.push({ label: parent.name, href: forumCategoryHref(parent.slug) });
  breadcrumbs.push({ label: category.name });

  const blockedReason = storage?.is_blocked
    ? "As publicações do fórum estão temporariamente pausadas porque o banco atingiu o limite de armazenamento."
    : null;

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={breadcrumbs} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="page-title">{category.name}</h1>
            {category.staff_only ? (
              <span className="forum-badge forum-badge--announcement">
                <i className="bi bi-shield-lock-fill" aria-hidden="true" /> Só equipe abre tópicos
              </span>
            ) : null}
            {category.is_archived ? (
              <span className="forum-badge forum-badge--locked">
                <i className="bi bi-archive-fill" aria-hidden="true" /> Arquivado
              </span>
            ) : null}
            {category.is_hidden ? (
              <span className="forum-badge forum-badge--hidden">
                <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculto
              </span>
            ) : null}
          </div>
          {category.description ? (
            <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">{category.description}</p>
          ) : (
            <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
              {isArea
                ? "Escolha um subfórum abaixo para ver os tópicos e participar."
                : "Participe dos tópicos deste fórum com respeito e objetividade."}
            </p>
          )}
        </header>
        <div className="forum-hero__actions">
          {canPost ? (
            <Link href={`${FORUM_BASE}/novo?categoria=${category.id}`} className="forum-btn">
              <i className="bi bi-plus-lg" aria-hidden="true" /> Novo tópico
            </Link>
          ) : null}
          <Link href={`${FORUM_BASE}/pesquisa?categoria=${category.id}`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-search" aria-hidden="true" /> Buscar neste fórum
          </Link>
          <Link href={FORUM_BASE} className="forum-btn forum-btn--ghost">
            <i className="bi bi-grid" aria-hidden="true" /> Índice do fórum
          </Link>
        </div>
      </div>

      {blockedReason ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{blockedReason}</span>
        </div>
      ) : null}

      {category.rules ? (
        <div className="forum-rules">
          <strong>Regras deste fórum</strong>
          {"\n"}
          {category.rules}
        </div>
      ) : null}

      {!isArea && !canPost && !category.is_archived && !storage?.is_blocked ? (
        <p className="forum-note">
          <i className="bi bi-info-circle" aria-hidden="true" /> Somente a equipe pode abrir tópicos neste fórum.
          Você pode responder aos tópicos existentes.
        </p>
      ) : null}
      {category.is_archived ? (
        <p className="forum-note">
          <i className="bi bi-archive" aria-hidden="true" /> Este fórum está arquivado: os tópicos continuam
          disponíveis para leitura, sem novas publicações ou respostas.
        </p>
      ) : null}

      {isArea ? (
        <ForumPanel
          title={`Subfóruns de ${category.name}`}
          aside={`${children.length} ${children.length === 1 ? "fórum" : "fóruns"}`}
        >
          {children.length === 0 ? (
            <p className="forum-table__empty">Nenhum subfórum disponível nesta área.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {children.map((forum) => {
                const stats = statsByCategory.get(forum.id);
                const topicCount = Number(stats?.topic_count ?? 0);
                const postCount = Number(stats?.post_count ?? 0);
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
                          <span className="forum-badge forum-badge--announcement">
                            <i className="bi bi-shield-lock-fill" aria-hidden="true" /> Só equipe
                          </span>
                        ) : null}
                        {forum.is_archived ? (
                          <span className="forum-badge forum-badge--locked">
                            <i className="bi bi-archive-fill" aria-hidden="true" /> Arquivado
                          </span>
                        ) : null}
                        {forum.is_hidden ? (
                          <span className="forum-badge forum-badge--hidden">
                            <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculto
                          </span>
                        ) : null}
                      </div>
                      {forum.description ? (
                        <p className="forum-table__muted mt-0.5 max-w-2xl">{forum.description}</p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="forum-table__muted">
                        {topicCount} {topicCount === 1 ? "tópico" : "tópicos"} · {postCount}{" "}
                        {postCount === 1 ? "mensagem" : "mensagens"}
                      </p>
                      {stats?.last_post_created_at ? (
                        <p className="forum-table__muted mt-0.5">
                          Última mensagem em {formatDateTimeBR(stats.last_post_created_at)}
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
        </ForumPanel>
      ) : null}

      <form
        method="get"
        action={basePath}
        className="ct-card ct-card-pad forum-filters"
        aria-label="Filtrar tópicos deste fórum"
      >
        <div className="forum-filters__field forum-filters__grow">
          <label htmlFor="forum-cat-q">Buscar</label>
          <input
            id="forum-cat-q"
            name="q"
            type="search"
            defaultValue={q}
            className="ct-input"
            placeholder="Título, mensagem, autor ou tag…"
            maxLength={100}
          />
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-cat-tipo">Tipo</label>
          <select id="forum-cat-tipo" name="tipo" defaultValue={tipo} className="ct-select">
            <option value="">Todos</option>
            {FORUM_TOPIC_TYPES.map((value) => (
              <option key={value} value={value}>
                {FORUM_TOPIC_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-cat-filtro">Situação</label>
          <select id="forum-cat-filtro" name="filtro" defaultValue={filtro} className="ct-select">
            {FORUM_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-cat-ordem">Ordem</label>
          <select id="forum-cat-ordem" name="ordem" defaultValue={ordem} className="ct-select">
            {FORUM_SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        {tag ? <input type="hidden" name="tag" value={tag} /> : null}
        <button type="submit" className="forum-btn">
          <i className="bi bi-funnel" aria-hidden="true" /> Filtrar
        </button>
        {hasFilters ? (
          <Link href={basePath} className="forum-btn forum-btn--ghost">
            <i className="bi bi-x-circle" aria-hidden="true" /> Limpar
          </Link>
        ) : null}
      </form>

      {tag ? (
        <div className="forum-toolbar">
          <span className="forum-note">Filtrando pela tag:</span>
          <span className="forum-tag">#{tag}</span>
          <Link href={basePath} className="forum-tool">
            <i className="bi bi-x" aria-hidden="true" /> Remover tag
          </Link>
        </div>
      ) : null}

      <ForumPanel
        title={isArea ? `Tópicos em ${category.name}` : `Tópicos em ${category.name}`}
        aside={
          topicsResult.total > 0
            ? `${topicsResult.total} ${topicsResult.total === 1 ? "tópico" : "tópicos"} · Página ${topicsResult.page} de ${topicsResult.pages}`
            : "Nenhum tópico"
        }
      >
        {topicsResult.items.length === 0 && q ? (
          <p className="forum-table__empty">
            {tipo || filtro || ordem !== "recentes" || tag
              ? "Nenhum tópico encontrado com esses filtros. Tente limpar os filtros."
              : `Nenhum tópico encontrado para “${q}”.`}
          </p>
        ) : (
          <ForumTopicTable
            items={topicsResult.items}
            authors={authors}
            showCategory={isArea}
            empty={
              isArea
                ? "Nenhum tópico nesta área ainda. Escolha um subfórum para começar uma conversa."
                : "Nenhum tópico publicado neste fórum ainda."
            }
          />
        )}
      </ForumPanel>

      {!isArea && topicsResult.items.length === 0 && canPost && !hasFilters ? (
        <div className="flex justify-center">
          <Link href={`${FORUM_BASE}/novo?categoria=${category.id}`} className="forum-btn">
            <i className="bi bi-plus-lg" aria-hidden="true" /> Criar o primeiro tópico
          </Link>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ForumPager
          page={topicsResult.page}
          pages={topicsResult.pages}
          basePath={basePath}
          query={pagerQuery}
          pageParam="pagina"
          drop={["post"]}
        />
        {topicsResult.total > 0 ? (
          <span className="forum-table__muted">
            Exibindo {topicsResult.items.length} de {topicsResult.total} ·{" "}
            {isArea ? "Tópicos da área e dos subfóruns" : `${FORUM_TOPICS_PER_PAGE} tópicos por página`}
          </span>
        ) : null}
      </div>
    </div>
  );
}

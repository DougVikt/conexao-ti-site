import type { Metadata } from "next";
import Link from "next/link";
import { ForumBreadcrumbs, ForumPager, ForumPanel, ForumTopicTable } from "@/components/forum/forum-ui";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  getForumAuthors,
  getForumCategories,
  getForumTopics,
  getForumViewerPermissions,
  sortForumCategories,
} from "@/lib/data/forum";
import {
  FORUM_BASE,
  FORUM_FILTERS,
  FORUM_LISTS,
  FORUM_LIST_LABELS,
  FORUM_SORTS,
  FORUM_TOPICS_PER_PAGE,
  FORUM_TOPIC_TYPES,
  FORUM_TOPIC_TYPE_LABELS,
  isForumFilter,
  isForumList,
  isForumSort,
  isForumTopicType,
} from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Pesquisar no fórum — Conexão TI",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ForumSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/pesquisa`);

  await getForumViewerPermissions(profile);
  const categories = await getForumCategories();
  const { areas, childrenByParent } = sortForumCategories(categories);

  const q = first(query.q).trim().slice(0, 100);
  const autor = first(query.autor).trim().slice(0, 80);
  const rawCategoria = first(query.categoria);
  const selectedCategory = categories.find((category) => category.id === rawCategoria) ?? null;
  const rawFiltro = first(query.filtro);
  const filtro = isForumFilter(rawFiltro) ? rawFiltro : "";
  const rawTipo = first(query.tipo);
  const tipo = isForumTopicType(rawTipo) ? rawTipo : "";
  const rawOrdem = first(query.ordem);
  const ordem = isForumSort(rawOrdem) ? rawOrdem : "recentes";
  const rawLista = first(query.lista);
  const lista = isForumList(rawLista) ? rawLista : "";
  const tag = first(query.tag).trim().toLowerCase().slice(0, 30);
  const parsedPage = Number.parseInt(first(query.p), 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const combinedSearch = [q, autor].filter(Boolean).join(" ").trim();

  const result = await getForumTopics({
    categoryId: selectedCategory?.id ?? null,
    search: combinedSearch || null,
    filter: filtro || null,
    type: tipo || null,
    list: lista || null,
    tag: tag || null,
    sort: ordem,
    page,
    size: FORUM_TOPICS_PER_PAGE,
    pinnedFirst: false,
  });

  const authors = await getForumAuthors(
    result.items.flatMap((topic) => [topic.author_id, topic.last_post_author_id]),
  );

  const hasFilters = Boolean(q || autor || selectedCategory || filtro || tipo || tag || lista || ordem !== "recentes");
  const basePath = `${FORUM_BASE}/pesquisa`;
  const preserved: Record<string, string | number | null> = {
    q: q || null,
    autor: autor || null,
    categoria: selectedCategory?.id ?? null,
    tipo: tipo || null,
    filtro: filtro || null,
    ordem: ordem !== "recentes" ? ordem : null,
    lista: lista || null,
    tag: tag || null,
  };

  const listTabs: { value: string; label: string }[] = [
    { value: "", label: "Todos os tópicos" },
    ...FORUM_LISTS.map((value) => ({ value, label: FORUM_LIST_LABELS[value] })),
  ];

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={[{ label: "Pesquisar" }]} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <h1 className="page-title mt-2">Pesquisar tópicos</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            Busque por título, conteúdo, autor ou tag e combine filtros por fórum, tipo, situação e ordem.
          </p>
        </header>
        <div className="forum-hero__actions">
          <Link href={FORUM_BASE} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Índice do fórum
          </Link>
          <Link href={`${FORUM_BASE}/novo`} className="forum-btn">
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo tópico
          </Link>
        </div>
      </div>

      <nav className="forum-toolbar" aria-label="Listas de tópicos">
        {listTabs.map((tab) => (
          <Link
            key={tab.value || "todos"}
            href={withQuery(basePath, { ...preserved, lista: tab.value || null, p: null })}
            className={lista === tab.value ? "forum-tool forum-tool--active" : "forum-tool"}
            aria-current={lista === tab.value ? "page" : undefined}
          >
            <i
              className={
                tab.value === "meus"
                  ? "bi bi-person-lines-fill"
                  : tab.value === "favoritos"
                    ? "bi bi-star"
                    : tab.value === "acompanhados"
                      ? "bi bi-bell"
                      : "bi bi-collection"
              }
              aria-hidden="true"
            />
            {tab.label}
          </Link>
        ))}
      </nav>

      <form
        method="get"
        action={basePath}
        className="ct-card ct-card-pad forum-filters"
        aria-label="Filtros de pesquisa"
      >
        {lista ? <input type="hidden" name="lista" value={lista} /> : null}
        <div className="forum-filters__field forum-filters__grow">
          <label htmlFor="forum-search-q">Buscar</label>
          <input
            id="forum-search-q"
            name="q"
            type="search"
            defaultValue={q}
            className="ct-input"
            placeholder="Título, mensagem, tag ou autor…"
            maxLength={100}
          />
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-autor">Autor</label>
          <input
            id="forum-search-autor"
            name="autor"
            type="text"
            defaultValue={autor}
            className="ct-input"
            placeholder="Nome do membro"
            maxLength={80}
          />
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-categoria">Fórum</label>
          <select
            id="forum-search-categoria"
            name="categoria"
            defaultValue={selectedCategory?.id ?? ""}
            className="ct-select"
          >
            <option value="">Todos os fóruns</option>
            {areas.map((area) => (
              <optgroup key={area.id} label={area.name}>
                <option value={area.id}>{area.name} (área inteira)</option>
                {(childrenByParent.get(area.id) ?? []).map((forum) => (
                  <option key={forum.id} value={forum.id}>
                    {forum.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-tipo">Tipo</label>
          <select id="forum-search-tipo" name="tipo" defaultValue={tipo} className="ct-select">
            <option value="">Todos</option>
            {FORUM_TOPIC_TYPES.map((value) => (
              <option key={value} value={value}>
                {FORUM_TOPIC_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-filtro">Situação</label>
          <select id="forum-search-filtro" name="filtro" defaultValue={filtro} className="ct-select">
            {FORUM_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-ordem">Ordem</label>
          <select id="forum-search-ordem" name="ordem" defaultValue={ordem} className="ct-select">
            {FORUM_SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="forum-filters__field">
          <label htmlFor="forum-search-tag">Tag</label>
          <input
            id="forum-search-tag"
            name="tag"
            type="text"
            defaultValue={tag}
            className="ct-input"
            placeholder="ex.: sql"
            maxLength={30}
          />
        </div>
        <button type="submit" className="forum-btn">
          <i className="bi bi-search" aria-hidden="true" /> Pesquisar
        </button>
        {hasFilters ? (
          <Link href={basePath} className="forum-btn forum-btn--ghost">
            <i className="bi bi-x-circle" aria-hidden="true" /> Limpar filtros
          </Link>
        ) : null}
      </form>

      <ForumPanel
        title={lista ? FORUM_LIST_LABELS[lista] : "Resultados"}
        aside={
          result.total > 0
            ? `${result.total} ${result.total === 1 ? "tópico" : "tópicos"} · Página ${result.page} de ${result.pages}`
            : "Nenhum tópico"
        }
      >
        <ForumTopicTable
          items={result.items}
          authors={authors}
          showCategory
          empty={
            hasFilters
              ? "Nenhum tópico encontrado com esses critérios. Tente remover filtros ou usar outros termos."
              : "Nenhum tópico publicado ainda."
          }
        />
      </ForumPanel>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ForumPager
          page={result.page}
          pages={result.pages}
          basePath={basePath}
          query={preserved}
          pageParam="p"
          drop={[]}
        />
        {result.total > 0 ? (
          <span className="forum-table__muted">
            Exibindo {result.items.length} de {result.total} · {FORUM_TOPICS_PER_PAGE} tópicos por página
          </span>
        ) : null}
      </div>
    </div>
  );
}

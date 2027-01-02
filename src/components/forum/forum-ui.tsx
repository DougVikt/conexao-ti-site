import Link from "next/link";
import type { ReactNode } from "react";
import {
  FORUM_DEFAULT_AVATAR,
  FORUM_TOPIC_TYPE_PILL,
  FORUM_TOPIC_TYPE_SHORT_LABELS,
  forumCategoryHref,
  forumMemberHref,
  forumRoleBadge,
  forumTopicHref,
  forumTopicTypeIcon,
  forumTopicTypeLabel,
} from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";
import { withQuery } from "@/lib/url";
import type { ForumAuthorRow, ForumTopicListRow, ForumTopicType, ProfileType } from "@/types/database";

/**
 * Componentes visuais compartilhados do fórum (sem estado, seguros para
 * renderização no servidor e reutilizados em ilhas client).
 */

export interface ForumAuthorLike {
  id: string;
  full_name: string;
  avatar_url: string;
  profile_type: ProfileType;
  bio?: string;
  signature?: string;
  joined_at?: string;
}

export function ForumAvatar({
  author,
  size = "md",
}: {
  author: Pick<ForumAuthorLike, "full_name" | "avatar_url"> | null | undefined;
  size?: "md" | "sm";
}) {
  const className = size === "sm" ? "forum-avatar forum-avatar--sm" : "forum-avatar";
  if (!author) {
    return (
      <span className={`${className} forum-avatar--placeholder`} aria-hidden="true">
        <i className="bi bi-person-x" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={author.avatar_url || FORUM_DEFAULT_AVATAR}
      alt=""
      className={className}
      width={size === "sm" ? 32 : 64}
      height={size === "sm" ? 32 : 64}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}

export function ForumRoleMark({ profileType }: { profileType: ProfileType }) {
  const badge = forumRoleBadge(profileType);
  if (!badge) return null;
  return (
    <span className={badge.className} title={badge.label}>
      <i className={`bi ${badge.icon}`} aria-hidden="true" />
      <span className="sr-only">{badge.label}</span>
    </span>
  );
}

export function ForumAuthorLink({
  author,
  link = true,
  showRole = true,
}: {
  author: (Pick<ForumAuthorLike, "id" | "full_name" | "profile_type"> & { avatar_url?: string }) | null | undefined;
  link?: boolean;
  showRole?: boolean;
}) {
  if (!author) {
    return <span className="forum-author__name text-[var(--text-subtle)]">Conta removida</span>;
  }
  const name = link ? (
    <Link href={forumMemberHref(author.id)}>{author.full_name}</Link>
  ) : (
    <span>{author.full_name}</span>
  );
  return (
    <span className="forum-author__name">
      {name}
      {showRole ? <ForumRoleMark profileType={author.profile_type} /> : null}
    </span>
  );
}

export function ForumTypePill({ type }: { type: ForumTopicType | string }) {
  const key = (type in FORUM_TOPIC_TYPE_SHORT_LABELS ? type : "discussao") as ForumTopicType;
  return (
    <span className={`pill ${FORUM_TOPIC_TYPE_PILL[key]}`} title={forumTopicTypeLabel(type)}>
      <i className={`bi ${forumTopicTypeIcon(type)}`} aria-hidden="true" />
      {FORUM_TOPIC_TYPE_SHORT_LABELS[key]}
    </span>
  );
}

export interface ForumTopicFlags {
  is_pinned?: boolean;
  is_locked?: boolean;
  is_announcement?: boolean;
  is_solved?: boolean;
  is_hidden?: boolean;
  moved_from?: string | null;
}

export function ForumTopicBadges({ topic }: { topic: ForumTopicFlags }) {
  return (
    <>
      {topic.is_pinned ? (
        <span className="forum-badge" title="Tópico fixado">
          <i className="bi bi-pin-angle-fill" aria-hidden="true" /> Fixado
        </span>
      ) : null}
      {topic.is_announcement ? (
        <span className="forum-badge forum-badge--announcement" title="Anúncio">
          <i className="bi bi-megaphone-fill" aria-hidden="true" /> Anúncio
        </span>
      ) : null}
      {topic.is_locked ? (
        <span className="forum-badge forum-badge--locked" title="Fechado para respostas">
          <i className="bi bi-lock-fill" aria-hidden="true" /> Fechado
        </span>
      ) : null}
      {topic.is_solved ? (
        <span className="forum-badge forum-badge--solved" title="Resolvido">
          <i className="bi bi-check-circle-fill" aria-hidden="true" /> Resolvido
        </span>
      ) : null}
      {topic.moved_from ? (
        <span className="forum-badge forum-badge--muted" title="Tópico movido de outro fórum">
          <i className="bi bi-arrow-left-right" aria-hidden="true" /> Movido
        </span>
      ) : null}
      {topic.is_hidden ? (
        <span className="forum-badge forum-badge--hidden" title="Oculto para membros">
          <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculto
        </span>
      ) : null}
    </>
  );
}

export function ForumBreadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="forum-crumbs" aria-label="Você está em">
      <Link href="/inicio/forum">Fórum</Link>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
          <span className="forum-crumbs__sep" aria-hidden="true">
            »
          </span>
          {item.href ? <Link href={item.href}>{item.label}</Link> : <span>{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function ForumPanel({
  title,
  aside,
  children,
  className,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className ? `forum-panel ${className}` : "forum-panel"}>
      {title || aside ? (
        <div className="forum-panel__head">
          {title ? <h2>{title}</h2> : <span />}
          {aside ? <small>{aside}</small> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface ForumPagerProps {
  page: number;
  pages: number;
  basePath: string;
  query?: Record<string, string | number | null | undefined>;
  /** Nome do parâmetro de página (padrão: `pagina`). */
  pageParam?: string;
  /** Parâmetros que devem ser descartados ao paginar (ex.: `post`). */
  drop?: string[];
}

export function ForumPager({ page, pages, basePath, query = {}, pageParam = "pagina", drop = ["post"] }: ForumPagerProps) {
  if (pages < 2) return null;
  const hrefFor = (target: number) => {
    const params: Record<string, string | number | null | undefined> = { ...query };
    for (const key of drop) delete params[key];
    params[pageParam] = target === 1 ? null : target;
    return withQuery(basePath, params);
  };
  const numbers: number[] = [];
  const start = Math.max(page - 2, 1);
  const end = Math.min(page + 2, pages);
  for (let n = start; n <= end; n += 1) numbers.push(n);

  const edge = (label: string, target: number, disabled: boolean) =>
    disabled ? (
      <span className="forum-pager__item forum-pager__item--disabled" aria-disabled="true">
        {label}
      </span>
    ) : (
      <Link href={hrefFor(target)} className="forum-pager__item">
        {label}
      </Link>
    );

  return (
    <nav className="forum-pager" aria-label="Paginação">
      {edge("Primeira", 1, page === 1)}
      {edge("Anterior", page - 1, page === 1)}
      {numbers.map((n) =>
        n === page ? (
          <span key={n} className="forum-pager__item" aria-current="page">
            {n}
          </span>
        ) : (
          <Link key={n} href={hrefFor(n)} className="forum-pager__item">
            {n}
          </Link>
        ),
      )}
      {edge("Próxima", page + 1, page === pages)}
      {edge("Última", pages, page === pages)}
    </nav>
  );
}

/** Tabela de tópicos no estilo do índice legado (Assunto, Autor, Respostas, Última mensagem). */
export function ForumTopicTable({
  items,
  authors,
  empty = "Nenhum tópico encontrado.",
  showCategory = false,
}: {
  items: ForumTopicListRow[];
  authors: Map<string, ForumAuthorRow>;
  empty?: string;
  showCategory?: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="forum-table-wrap">
        <table className="forum-table forum-table--topics">
          <thead>
            <tr>
              <th scope="col">Assunto</th>
              <th scope="col">Autor</th>
              <th scope="col">Respostas</th>
              <th scope="col">Última mensagem</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={4} className="forum-table__empty">
                {empty}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="forum-table-wrap">
      <table className="forum-table forum-table--topics">
        <thead>
          <tr>
            <th scope="col">Assunto</th>
            <th scope="col">Autor</th>
            <th scope="col">Respostas</th>
            <th scope="col">Última mensagem</th>
          </tr>
        </thead>
        <tbody>
          {items.map((topic) => {
            const author = topic.author_id ? authors.get(topic.author_id) ?? null : null;
            const lastAuthor = topic.last_post_author_id ? authors.get(topic.last_post_author_id) ?? null : null;
            return (
              <tr key={topic.id}>
                <td data-label="Assunto">
                  <div className="forum-topic-title">
                    <ForumTopicBadges topic={topic} />
                    <Link href={forumTopicHref(topic.id)}>{topic.title}</Link>
                    <ForumTypePill type={topic.type} />
                  </div>
                  <div className="forum-table__muted mt-1">
                    por{" "}
                    {author ? (
                      <Link href={forumMemberHref(author.id)} className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]">
                        {author.full_name}
                      </Link>
                    ) : (
                      "Conta removida"
                    )}
                    {showCategory ? (
                      <>
                        {" "}
                        em{" "}
                        <Link
                          href={forumCategoryHref(topic.category_slug)}
                          className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                        >
                          {topic.category_name}
                        </Link>
                      </>
                    ) : null}
                    {" · "}
                    {formatDateTimeBR(topic.created_at)}
                  </div>
                  {topic.tags.length > 0 ? (
                    <div className="forum-tags-inline">
                      {topic.tags.map((tag) => (
                        <Link
                          key={tag}
                          href={withQuery("/inicio/forum/pesquisa", { tag })}
                          className="forum-tag"
                        >
                          #{tag}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </td>
                <td data-label="Autor" className="whitespace-nowrap">
                  {author ? (
                    <Link
                      href={forumMemberHref(author.id)}
                      className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                    >
                      {author.full_name}
                      <ForumRoleMark profileType={author.profile_type} />
                    </Link>
                  ) : (
                    <span className="text-[var(--text-subtle)]">Conta removida</span>
                  )}
                </td>
                <td data-label="Respostas" className="whitespace-nowrap font-code text-[0.8rem]">
                  {topic.replies}
                </td>
                <td data-label="Última mensagem">
                  {topic.last_post_at && topic.last_post_id ? (
                    <div>
                      {lastAuthor ? (
                        <Link
                          href={forumMemberHref(lastAuthor.id)}
                          className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                        >
                          {lastAuthor.full_name}
                        </Link>
                      ) : (
                        <span className="text-[var(--text-subtle)]">Conta removida</span>
                      )}
                      <div className="forum-table__muted">
                        <Link
                          href={forumTopicHref(topic.id, topic.last_post_id)}
                          className="hover:text-[var(--brand-primary)]"
                        >
                          {formatDateTimeBR(topic.last_post_at)}
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <span className="forum-table__muted">Sem mensagens</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Linha de tópico "compacta" usada em painéis de destaque. */
export function ForumTopicCompactList({
  items,
  empty = "Nenhum tópico ainda.",
}: {
  items: ForumTopicListRow[];
  empty?: string;
}) {
  if (items.length === 0) return <p className="forum-table__empty">{empty}</p>;
  return (
    <ul className="divide-y divide-[var(--border-subtle)]">
      {items.map((topic) => (
        <li key={topic.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0">
            <div className="forum-topic-title">
              <ForumTopicBadges topic={{ ...topic, is_announcement: false, moved_from: null, is_hidden: false }} />
              <Link href={forumTopicHref(topic.id)}>{topic.title}</Link>
            </div>
            <div className="forum-table__muted mt-0.5">
              {topic.category_name} · {topic.replies} {topic.replies === 1 ? "resposta" : "respostas"}
            </div>
          </div>
          <span className="forum-table__muted shrink-0 font-code">
            {formatDateTimeBR(topic.last_post_at ?? topic.created_at)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type { ForumTopicType };

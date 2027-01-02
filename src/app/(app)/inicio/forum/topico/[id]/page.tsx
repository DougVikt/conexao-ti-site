import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForumBreadcrumbs, ForumPager, ForumTypePill, ForumTopicBadges } from "@/components/forum/forum-ui";
import { ForumTopicThread, type ForumThreadViewer } from "@/components/forum/topic-thread";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  getForumAuthors,
  getForumCategories,
  getForumPostPage,
  getForumPostsPage,
  getForumStorageStatus,
  getForumTopicById,
  getForumTopicEngagement,
  getForumTopicTags,
  getForumViewerPermissions,
  getMovableForumCategories,
  isUuid,
} from "@/lib/data/forum";
import {
  FORUM_BASE,
  FORUM_POSTS_PER_PAGE,
  forumCategoryHref,
  isWithinForumEditWindow,
  type ForumPostView,
} from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Tópico — Fórum — Conexão TI",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ForumTopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/topico/${id}`);

  if (!isUuid(id)) notFound();

  const topicRow = await getForumTopicById(id);
  if (!topicRow) notFound();

  const [{ viewer }, categories, storage] = await Promise.all([
    getForumViewerPermissions(profile),
    getForumCategories(),
    getForumStorageStatus(),
  ]);

  const category = categories.find((item) => item.id === topicRow.category_id);
  if (!category) notFound();
  const parent = category.parent_id ? categories.find((item) => item.id === category.parent_id) ?? null : null;

  const rawPost = first(query.post);
  const rawPage = first(query.pagina);
  let page = Number.parseInt(rawPage, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  let highlightPostId: string | null = null;

  if (isUuid(rawPost)) {
    const postPage = await getForumPostPage(rawPost);
    page = postPage;
    highlightPostId = rawPost;
  }

  const [postsPage, tags, engagement] = await Promise.all([
    getForumPostsPage(id, page),
    getForumTopicTags(id),
    getForumTopicEngagement(id, profile.id),
  ]);

  const currentPage = postsPage.page;
  const authors = await getForumAuthors([
    topicRow.author_id,
    topicRow.solved_by,
    ...postsPage.items.flatMap((post) => [post.author_id, post.edited_by]),
  ]);

  const posts: ForumPostView[] = postsPage.items.map((post, index) => {
    const author = post.author_id ? authors.get(post.author_id) ?? null : null;
    const isFirst = currentPage === 1 && index === 0;
    const own = Boolean(post.author_id && post.author_id === profile.id);
    const withinWindow = isWithinForumEditWindow(post.created_at);
    const canEdit = viewer.canModerate || (own && !topicRow.is_locked && !post.is_hidden && withinWindow);
    const canReport = !own && !post.is_hidden;
    const canModeratePost = viewer.canModerate && !isFirst;
    const canDeletePost = viewer.canDelete && !isFirst;
    const editedByAuthor = post.edited_by ? authors.get(post.edited_by) ?? null : null;
    return {
      id: post.id,
      authorId: post.author_id,
      author,
      body: post.body,
      replyTo: post.reply_to,
      isHidden: post.is_hidden,
      editedAt: post.edited_at,
      editedByName: post.edited_by ? (editedByAuthor?.full_name ?? null) : null,
      createdAt: post.created_at,
      isFirst,
      canEdit,
      canReport,
      canModerate: canModeratePost,
      canDelete: canDeletePost,
    };
  });

  const threadViewer: ForumThreadViewer = {
    id: profile.id,
    isSuperAdmin: viewer.isSuperAdmin,
    isForumStaff: viewer.isForumStaff,
    canModerate: viewer.canModerate,
    canCreateStaffTopics: viewer.canCreateStaffTopics,
    canDelete: viewer.canDelete,
  };

  const canSolve = topicRow.author_id === profile.id || viewer.canModerate;

  let replyBlockedReason: string | null = null;
  if (storage?.is_blocked) {
    replyBlockedReason =
      "As publicações do fórum estão temporariamente pausadas porque o banco de dados atingiu o limite de armazenamento.";
  } else if (category.is_archived) {
    replyBlockedReason = "Este fórum está arquivado e não aceita novas respostas.";
  } else if (topicRow.is_locked && !viewer.canModerate) {
    replyBlockedReason = "Este tópico está fechado para novas respostas.";
  }
  const canReply = replyBlockedReason === null;

  const movableCategories = viewer.canModerate
    ? getMovableForumCategories(categories, viewer, topicRow.category_id).map((group) => ({
        area: { id: group.area.id, name: group.area.name },
        forums: group.forums.map((forum) => ({ id: forum.id, name: forum.name })),
      }))
    : [];

  const movedFrom = topicRow.moved_from
    ? categories.find((item) => item.id === topicRow.moved_from) ?? null
    : null;

  const breadcrumbs: { label: string; href?: string }[] = [];
  if (parent) breadcrumbs.push({ label: parent.name, href: forumCategoryHref(parent.slug) });
  breadcrumbs.push({ label: category.name, href: forumCategoryHref(category.slug) });
  breadcrumbs.push({ label: topicRow.title });

  const basePath = `${FORUM_BASE}/topico/${topicRow.id}`;

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={breadcrumbs} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <ForumTopicBadges topic={topicRow} />
          </div>
        </header>
        <div className="forum-hero__actions">
          <Link href={forumCategoryHref(category.slug)} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Voltar para {category.name}
          </Link>
          <Link href={`${FORUM_BASE}/pesquisa?categoria=${category.id}`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-search" aria-hidden="true" /> Buscar neste fórum
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="page-title">{topicRow.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
          <ForumTypePill type={topicRow.type} />
          <span>
            por{" "}
            {topicRow.author_id && authors.get(topicRow.author_id) ? (
              <Link
                href={`${FORUM_BASE}/membros/${topicRow.author_id}`}
                className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
              >
                {authors.get(topicRow.author_id)?.full_name}
              </Link>
            ) : (
              "Conta removida"
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatDateTimeBR(topicRow.created_at)}</span>
          {movedFrom ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Movido de {movedFrom.name}</span>
            </>
          ) : null}
          {tags.length > 0 ? (
            <span className="forum-tags-inline">
              {tags.map((tag) => (
                <Link
                  key={tag}
                  href={withQuery(`${FORUM_BASE}/pesquisa`, { tag })}
                  className="forum-tag"
                >
                  #{tag}
                </Link>
              ))}
            </span>
          ) : null}
        </div>
      </div>

      <ForumTopicThread
        topic={{
          id: topicRow.id,
          title: topicRow.title,
          type: topicRow.type,
          isPinned: topicRow.is_pinned,
          isLocked: topicRow.is_locked,
          isHidden: topicRow.is_hidden,
          isAnnouncement: topicRow.is_announcement,
          isSolved: topicRow.is_solved,
          movedFromName: movedFrom?.name ?? null,
          createdAt: topicRow.created_at,
        }}
        posts={posts}
        viewer={threadViewer}
        canSolve={canSolve}
        canReply={canReply}
        replyBlockedReason={replyBlockedReason}
        movableCategories={movableCategories}
        engagement={engagement}
        highlightPostId={highlightPostId}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ForumPager
          page={currentPage}
          pages={postsPage.pages}
          basePath={basePath}
          query={{ post: highlightPostId }}
          pageParam="pagina"
          drop={["post"]}
        />
        {postsPage.total > 0 ? (
          <span className="forum-table__muted">
            {postsPage.total} {postsPage.total === 1 ? "mensagem" : "mensagens"} · {FORUM_POSTS_PER_PAGE} por página ·
            Página {currentPage} de {postsPage.pages}
          </span>
        ) : null}
      </div>
    </div>
  );
}

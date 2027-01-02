"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  createForumReplyAction,
  deleteForumPostAction,
  deleteForumTopicAction,
  editForumPostAction,
  moderateForumPostAction,
  moderateForumTopicAction,
  reportForumPostAction,
  setForumTopicSolvedAction,
  toggleForumBookmarkAction,
  toggleForumReactionAction,
  toggleForumSubscriptionAction,
} from "@/app/(app)/inicio/forum/actions";
import { PendingSpinner } from "@/components/admin/admin-ui";
import { BbcodeEditor } from "@/components/forum/bbcode-editor";
import { ForumAvatar, ForumRoleMark } from "@/components/forum/forum-ui";
import {
  FORUM_BASE,
  FORUM_BODY_MAX,
  FORUM_REASON_MAX,
  FORUM_ROLE_LABELS,
  forumCategoryHref,
  forumMemberHref,
  forumRoleBadge,
  forumTopicHref,
  type ForumPostView,
} from "@/lib/forum";
import { ForumBbcode, FORUM_SIGNATURE_TAGS } from "@/lib/forum-bbcode";
import { formatDateBR, formatDateTimeBR } from "@/lib/format";
import type { ForumTopicType } from "@/types/database";

export interface ForumThreadTopic {
  id: string;
  title: string;
  type: ForumTopicType;
  isPinned: boolean;
  isLocked: boolean;
  isHidden: boolean;
  isAnnouncement: boolean;
  isSolved: boolean;
  movedFromName: string | null;
  createdAt: string;
}

export interface ForumThreadViewer {
  id: string;
  isSuperAdmin: boolean;
  isForumStaff: boolean;
  canModerate: boolean;
  canCreateStaffTopics: boolean;
  canDelete: boolean;
}

export interface ForumThreadProps {
  topic: ForumThreadTopic;
  posts: ForumPostView[];
  viewer: ForumThreadViewer;
  canSolve: boolean;
  canReply: boolean;
  replyBlockedReason: string | null;
  movableCategories: { area: { id: string; name: string }; forums: { id: string; name: string }[] }[];
  engagement: { likes: number; liked: boolean; bookmarked: boolean; subscribed: boolean };
  highlightPostId?: string | null;
}

interface Feedback {
  kind: "success" | "error";
  message: string;
}

function shortPostId(id: string): string {
  return id.slice(0, 8);
}

function quoteAuthor(name: string): string {
  return name.replace(/[[\]]/g, "").slice(0, 80) || "Membro";
}

export function ForumTopicThread({
  topic,
  posts,
  viewer,
  canSolve,
  canReply,
  replyBlockedReason,
  movableCategories,
  engagement,
  highlightPostId,
}: ForumThreadProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [likes, setLikes] = useState({ liked: engagement.liked, count: engagement.likes });
  const [bookmarked, setBookmarked] = useState(engagement.bookmarked);
  const [subscribed, setSubscribed] = useState(engagement.subscribed);

  const [replyValue, setReplyValue] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyTargetName, setReplyTargetName] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportError, setReportError] = useState<string | null>(null);

  const [confirmPostDeleteId, setConfirmPostDeleteId] = useState<string | null>(null);
  const [confirmTopicDelete, setConfirmTopicDelete] = useState(false);
  const [moveTarget, setMoveTarget] = useState("");

  useEffect(() => {
    if (!highlightPostId) return;
    const el = document.getElementById(`post-${highlightPostId}`);
    if (el) el.scrollIntoView({ block: "start" });
  }, [highlightPostId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 7000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const showFeedback = (kind: Feedback["kind"], message: string) => setFeedback({ kind, message });

  /* ---------- Ferramentas do tópico ---------- */

  function handleShare() {
    const url = window.location.href.split("#")[0];
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => showFeedback("success", "Endereço do tópico copiado."))
        .catch(() => showFeedback("error", "Não foi possível copiar o endereço neste navegador."));
    } else {
      showFeedback("error", "Não foi possível copiar o endereço neste navegador.");
    }
  }

  function handleToggleLike() {
    startTransition(async () => {
      const result = await toggleForumReactionAction(topic.id);
      if (result.ok && result.data) {
        setLikes({ liked: result.data.active, count: result.data.likes });
      } else if (!result.ok) {
        showFeedback("error", result.message);
      }
    });
  }

  function handleToggleBookmark() {
    startTransition(async () => {
      const result = await toggleForumBookmarkAction(topic.id);
      if (result.ok && result.data) {
        setBookmarked(result.data.active);
        showFeedback("success", result.data.active ? "Tópico adicionado aos favoritos." : "Tópico removido dos favoritos.");
      } else if (!result.ok) {
        showFeedback("error", result.message);
      }
    });
  }

  function handleToggleSubscription() {
    startTransition(async () => {
      const result = await toggleForumSubscriptionAction(topic.id);
      if (result.ok && result.data) {
        setSubscribed(result.data.active);
        showFeedback(
          "success",
          result.data.active
            ? "Você passou a acompanhar todas as respostas deste tópico."
            : "Você deixou de acompanhar este tópico.",
        );
      } else if (!result.ok) {
        showFeedback("error", result.message);
      }
    });
  }

  /* ---------- Moderação do tópico ---------- */

  function runTopicModeration(action: string, value = "") {
    const formData = new FormData();
    formData.set("topic_id", topic.id);
    formData.set("action", action);
    formData.set("value", value);
    startTransition(async () => {
      const result = await moderateForumTopicAction(null, formData);
      if (result.ok) {
        showFeedback("success", result.message ?? "Tópico moderado.");
        if (action === "move") setMoveTarget("");
        router.refresh();
      } else {
        showFeedback("error", result.message);
      }
    });
  }

  function handleToggleSolved() {
    startTransition(async () => {
      const result = await setForumTopicSolvedAction(topic.id, !topic.isSolved);
      if (result.ok) {
        showFeedback("success", result.message ?? "Tópico atualizado.");
        router.refresh();
      } else {
        showFeedback("error", result.message);
      }
    });
  }

  function handleDeleteTopic() {
    startTransition(async () => {
      const result = await deleteForumTopicAction(topic.id);
      if (result.ok) {
        const slug = result.data?.categorySlug ?? null;
        router.push(slug ? forumCategoryHref(slug) : FORUM_BASE);
        router.refresh();
      } else {
        setConfirmTopicDelete(false);
        showFeedback("error", result.message);
      }
    });
  }

  /* ---------- Mensagens ---------- */

  function startReply(post: ForumPostView, quote: boolean) {
    setReplyTo(post.id);
    setReplyTargetName(post.author?.full_name ?? "Conta removida");
    if (quote) {
      const cleanBody = post.body
        .replace(/\[quote(?:=[^\]]*)?\][\s\S]*?\[\/quote\]\s*/gi, "")
        .trim()
        .slice(0, 600);
      const block = `[quote=${quoteAuthor(post.author?.full_name ?? "Conta removida")}]${cleanBody}[/quote]`;
      setReplyValue((current) => (current.trim() ? `${current.replace(/\s+$/, "")}\n${block}\n` : `${block}\n`));
    }
    requestAnimationFrame(() => {
      document.getElementById("forum-reply-body")?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("forum-reply-body")?.focus();
    });
  }

  function clearReplyTarget() {
    setReplyTo(null);
    setReplyTargetName(null);
  }

  function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReplyError(null);
    if (replyValue.trim().length < 2) {
      setReplyError("A mensagem deve ter pelo menos 2 caracteres.");
      return;
    }
    const formData = new FormData();
    formData.set("topic_id", topic.id);
    formData.set("reply_to", replyTo ?? "");
    formData.set("body", replyValue);
    startTransition(async () => {
      const result = await createForumReplyAction(null, formData);
      if (result.ok && result.data) {
        setReplyValue("");
        clearReplyTarget();
        router.push(`${forumTopicHref(topic.id, result.data.postId)}#post-${result.data.postId}`);
        router.refresh();
      } else if (!result.ok) {
        setReplyError(result.fieldErrors?.body ?? result.message);
      }
    });
  }

  function startEdit(post: ForumPostView) {
    setEditingPostId(post.id);
    setEditTitle(topic.title);
    setEditBody(post.body);
    setEditError(null);
    setConfirmPostDeleteId(null);
    setReportingPostId(null);
  }

  function handleEditSubmit(event: FormEvent<HTMLFormElement>, post: ForumPostView) {
    event.preventDefault();
    setEditError(null);
    const formData = new FormData();
    formData.set("post_id", post.id);
    formData.set("title", post.isFirst ? editTitle : "");
    formData.set("body", editBody);
    startTransition(async () => {
      const result = await editForumPostAction(null, formData);
      if (result.ok) {
        setEditingPostId(null);
        showFeedback("success", result.message ?? "Mensagem editada.");
        router.refresh();
      } else {
        setEditError(result.fieldErrors?.body ?? result.fieldErrors?.title ?? result.message);
      }
    });
  }

  function handleModeratePost(post: ForumPostView) {
    startTransition(async () => {
      const result = await moderateForumPostAction(post.id);
      if (result.ok) {
        showFeedback("success", result.message ?? "Mensagem moderada.");
        router.refresh();
      } else {
        showFeedback("error", result.message);
      }
    });
  }

  function handleDeletePost(post: ForumPostView) {
    startTransition(async () => {
      const result = await deleteForumPostAction(post.id);
      if (result.ok) {
        setConfirmPostDeleteId(null);
        showFeedback("success", result.message ?? "Mensagem excluída.");
        router.refresh();
      } else {
        showFeedback("error", result.message);
      }
    });
  }

  function handleReportSubmit(event: FormEvent<HTMLFormElement>, post: ForumPostView) {
    event.preventDefault();
    setReportError(null);
    const formData = new FormData();
    formData.set("post_id", post.id);
    formData.set("reason", reportReason);
    startTransition(async () => {
      const result = await reportForumPostAction(null, formData);
      if (result.ok) {
        setReportingPostId(null);
        setReportReason("");
        showFeedback("success", result.message ?? "Denúncia enviada.");
      } else {
        setReportError(result.fieldErrors?.reason ?? result.message);
      }
    });
  }

  return (
    <div className="forum-shell">
      <div aria-live="polite" className="flex flex-col gap-2">
        {feedback ? (
          <div
            className={feedback.kind === "success" ? "ct-alert ct-alert-success flex items-start gap-2" : "ct-alert ct-alert-error flex items-start gap-2"}
            role={feedback.kind === "success" ? "status" : "alert"}
          >
            <i
              className={feedback.kind === "success" ? "bi bi-check-circle mt-0.5 shrink-0" : "bi bi-exclamation-octagon mt-0.5 shrink-0"}
              aria-hidden="true"
            />
            <span>{feedback.message}</span>
          </div>
        ) : null}
      </div>

      {/* Ferramentas do tópico */}
      <div className="forum-toolbar" role="toolbar" aria-label="Ferramentas do tópico">
        <button type="button" className="forum-tool" onClick={handleShare}>
          <i className="bi bi-link-45deg" aria-hidden="true" /> Compartilhar
        </button>
        <button
          type="button"
          className={bookmarked ? "forum-tool forum-tool--active" : "forum-tool"}
          onClick={handleToggleBookmark}
          disabled={isPending}
          aria-pressed={bookmarked}
        >
          <i className={bookmarked ? "bi bi-star-fill" : "bi bi-star"} aria-hidden="true" />{" "}
          {bookmarked ? "Remover dos favoritos" : "Favoritar"}
        </button>
        <button
          type="button"
          className={likes.liked ? "forum-tool forum-tool--active" : "forum-tool"}
          onClick={handleToggleLike}
          disabled={isPending}
          aria-pressed={likes.liked}
        >
          <i className={likes.liked ? "bi bi-heart-fill" : "bi bi-heart"} aria-hidden="true" />{" "}
          {likes.liked ? "Descurtir" : "Curtir"} ({likes.count})
        </button>
        <button
          type="button"
          className={subscribed ? "forum-tool forum-tool--active" : "forum-tool"}
          onClick={handleToggleSubscription}
          disabled={isPending}
          aria-pressed={subscribed}
        >
          <i className={subscribed ? "bi bi-bell-fill" : "bi bi-bell"} aria-hidden="true" />{" "}
          {subscribed ? "Acompanhando todas as respostas" : "Acompanhar todas as respostas"}
        </button>
      </div>

      {/* Moderação no tópico */}
      {canSolve || viewer.canModerate || viewer.canDelete ? (
        <div className="forum-toolbar forum-toolbar--between" role="toolbar" aria-label="Moderação do tópico">
          <div className="forum-toolbar">
            {canSolve ? (
              <button type="button" className="forum-tool" onClick={handleToggleSolved} disabled={isPending}>
                <i className={topic.isSolved ? "bi bi-x-circle" : "bi bi-check2-circle"} aria-hidden="true" />{" "}
                {topic.isSolved ? "Desmarcar resolvido" : "Marcar resolvido"}
              </button>
            ) : null}
            {viewer.canModerate ? (
              <>
                <button
                  type="button"
                  className={topic.isPinned ? "forum-tool forum-tool--active" : "forum-tool"}
                  onClick={() => runTopicModeration("toggle_pinned")}
                  disabled={isPending}
                  aria-pressed={topic.isPinned}
                >
                  <i className="bi bi-pin-angle" aria-hidden="true" /> {topic.isPinned ? "Desafixar" : "Fixar"}
                </button>
                <button
                  type="button"
                  className={topic.isLocked ? "forum-tool forum-tool--active" : "forum-tool"}
                  onClick={() => runTopicModeration("toggle_locked")}
                  disabled={isPending}
                  aria-pressed={topic.isLocked}
                >
                  <i className={topic.isLocked ? "bi bi-unlock" : "bi bi-lock"} aria-hidden="true" />{" "}
                  {topic.isLocked ? "Reabrir" : "Fechar"}
                </button>
                <button
                  type="button"
                  className={topic.isAnnouncement ? "forum-tool forum-tool--active" : "forum-tool"}
                  onClick={() => runTopicModeration("toggle_announcement")}
                  disabled={isPending}
                  aria-pressed={topic.isAnnouncement}
                >
                  <i className="bi bi-megaphone" aria-hidden="true" />{" "}
                  {topic.isAnnouncement ? "Remover anúncio" : "Tornar anúncio"}
                </button>
                <button
                  type="button"
                  className={topic.isHidden ? "forum-tool forum-tool--active" : "forum-tool"}
                  onClick={() => runTopicModeration("toggle_hidden")}
                  disabled={isPending}
                  aria-pressed={topic.isHidden}
                >
                  <i className={topic.isHidden ? "bi bi-eye" : "bi bi-eye-slash"} aria-hidden="true" />{" "}
                  {topic.isHidden ? "Reexibir tópico" : "Ocultar tópico"}
                </button>
              </>
            ) : null}
            {viewer.canDelete ? (
              <button
                type="button"
                className="forum-tool forum-tool--danger"
                onClick={() => setConfirmTopicDelete(true)}
                disabled={isPending || confirmTopicDelete}
                aria-expanded={confirmTopicDelete}
              >
                <i className="bi bi-trash3" aria-hidden="true" /> Excluir tópico
              </button>
            ) : null}
          </div>
          {viewer.canModerate && movableCategories.length > 0 ? (
            <div className="forum-toolbar">
              <label htmlFor="forum-move-target" className="sr-only">
                Mover tópico para
              </label>
              <select
                id="forum-move-target"
                className="ct-select !min-h-[34px] !w-auto !py-1.5 !text-[0.78rem]"
                value={moveTarget}
                onChange={(event) => setMoveTarget(event.target.value)}
                disabled={isPending}
              >
                <option value="">Mover para…</option>
                {movableCategories.map((group) => (
                  <optgroup key={group.area.id} label={group.area.name}>
                    {group.forums.map((forum) => (
                      <option key={forum.id} value={forum.id}>
                        {forum.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <button
                type="button"
                className="forum-tool"
                onClick={() => runTopicModeration("move", moveTarget)}
                disabled={isPending || !moveTarget}
              >
                <i className="bi bi-arrow-right-circle" aria-hidden="true" /> Mover
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {confirmTopicDelete ? (
        <div className="ct-alert ct-alert-warn flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão do tópico">
          <span className="text-sm">
            Excluir definitivamente este tópico e todas as suas mensagens? A ação libera espaço no banco, não pode ser
            desfeita e fica registrada no histórico de moderação.
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="btn-danger btn-sm" onClick={handleDeleteTopic} disabled={isPending}>
              {isPending ? <PendingSpinner /> : <i className="bi bi-trash3" aria-hidden="true" />} Confirmar exclusão
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setConfirmTopicDelete(false)}
              disabled={isPending}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      {/* Mensagens */}
      <div className="forum-panel" id="forum-posts">
        {posts.length === 0 ? (
          <p className="forum-table__empty">Nenhuma mensagem nesta página.</p>
        ) : (
          posts.map((post) => {
            const author = post.author;
            const badge = author ? forumRoleBadge(author.profile_type) : null;
            const isEditing = editingPostId === post.id;
            const isReporting = reportingPostId === post.id;
            const confirmingDelete = confirmPostDeleteId === post.id;
            const classes = [
              "forum-post",
              post.isHidden ? "forum-post--hidden" : "",
              highlightPostId === post.id ? "forum-post--highlight" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <article key={post.id} id={`post-${post.id}`} className={classes}>
                <div className="forum-post__author">
                  <ForumAvatar author={author} />
                  <div className="flex flex-col gap-0.5 min-w-0 w-full">
                    {author ? (
                      <Link
                        href={forumMemberHref(author.id)}
                        className="forum-author__name hover:text-[var(--brand-primary)]"
                      >
                        {author.full_name}
                      </Link>
                    ) : (
                      <span className="forum-author__name text-[var(--text-subtle)]">Conta removida</span>
                    )}
                    <span className="forum-author__meta inline-flex items-center gap-1">
                      {author ? FORUM_ROLE_LABELS[author.profile_type] : "Sem autor"}
                      {badge ? <ForumRoleMark profileType={author!.profile_type} /> : null}
                    </span>
                    {author?.joined_at ? (
                      <span className="forum-author__meta">Registro: {formatDateBR(author.joined_at)}</span>
                    ) : null}
                  </div>
                </div>

                <div className="forum-post__content">
                  <div className="forum-post__meta">
                    <span>
                      {formatDateTimeBR(post.createdAt)}
                      {post.isHidden ? " · OCULTA" : ""}
                      {post.isFirst ? " · Primeira mensagem" : ""}
                    </span>
                    <a href={`#post-${post.id}`} title="Link direto para esta mensagem">
                      #{shortPostId(post.id)}
                    </a>
                  </div>

                  {post.replyTo ? (
                    <div className="forum-post__replyto">
                      Em resposta a{" "}
                      <Link href={forumTopicHref(topic.id, post.replyTo)}>#{shortPostId(post.replyTo)}</Link>
                    </div>
                  ) : null}

                  {isEditing ? (
                    <form
                      onSubmit={(event) => handleEditSubmit(event, post)}
                      className="flex flex-col gap-3"
                      noValidate
                    >
                      {editError ? (
                        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{editError}</span>
                        </div>
                      ) : null}
                      {post.isFirst ? (
                        <div>
                          <label htmlFor={`edit-title-${post.id}`} className="ct-label">
                            Título do tópico
                          </label>
                          <input
                            id={`edit-title-${post.id}`}
                            type="text"
                            value={editTitle}
                            onChange={(event) => setEditTitle(event.target.value)}
                            minLength={5}
                            maxLength={120}
                            required
                            className="ct-input"
                          />
                        </div>
                      ) : null}
                      <BbcodeEditor
                        name="body"
                        id={`edit-body-${post.id}`}
                        value={editBody}
                        onChange={setEditBody}
                        rows={8}
                        maxLength={FORUM_BODY_MAX}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending}>
                          {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />} Salvar edição
                        </button>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => {
                            setEditingPostId(null);
                            setEditError(null);
                          }}
                          disabled={isPending}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <ForumBbcode source={post.body} />
                      {post.editedAt ? (
                        <p className="forum-edited">
                          Editada{post.editedByName ? ` por ${post.editedByName}` : ""} em {formatDateTimeBR(post.editedAt)}
                        </p>
                      ) : null}
                      {author?.signature ? (
                        <div className="forum-signature">
                          <ForumBbcode source={author.signature} allowed={FORUM_SIGNATURE_TAGS} />
                        </div>
                      ) : null}
                    </>
                  )}

                  {!isEditing ? (
                    <div className="forum-post__actions">
                      {canReply ? (
                        <>
                          <button type="button" className="forum-tool" onClick={() => startReply(post, true)}>
                            <i className="bi bi-quote" aria-hidden="true" /> Citar
                          </button>
                          <button type="button" className="forum-tool" onClick={() => startReply(post, false)}>
                            <i className="bi bi-reply" aria-hidden="true" /> Responder
                          </button>
                        </>
                      ) : null}
                      {post.canEdit ? (
                        <button type="button" className="forum-tool" onClick={() => startEdit(post)} disabled={isPending}>
                          <i className="bi bi-pencil-square" aria-hidden="true" /> Editar
                        </button>
                      ) : null}
                      {post.canReport ? (
                        <button
                          type="button"
                          className="forum-tool"
                          onClick={() => {
                            setReportingPostId(isReporting ? null : post.id);
                            setReportReason("");
                            setReportError(null);
                            setConfirmPostDeleteId(null);
                          }}
                          aria-expanded={isReporting}
                          disabled={isPending}
                        >
                          <i className="bi bi-flag" aria-hidden="true" /> Denunciar
                        </button>
                      ) : null}
                      {post.canModerate ? (
                        <button
                          type="button"
                          className="forum-tool"
                          onClick={() => handleModeratePost(post)}
                          disabled={isPending}
                        >
                          <i className={post.isHidden ? "bi bi-eye" : "bi bi-eye-slash"} aria-hidden="true" />{" "}
                          {post.isHidden ? "Reexibir" : "Ocultar"}
                        </button>
                      ) : null}
                      {post.canDelete ? (
                        <button
                          type="button"
                          className="forum-tool forum-tool--danger"
                          onClick={() => setConfirmPostDeleteId(confirmingDelete ? null : post.id)}
                          aria-expanded={confirmingDelete}
                          disabled={isPending}
                        >
                          <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {confirmingDelete && post.canDelete ? (
                    <div
                      className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2"
                      role="group"
                      aria-label="Confirmação de exclusão da mensagem"
                    >
                      <span className="text-xs">
                        Excluir definitivamente esta mensagem? A ação não pode ser desfeita e fica registrada no
                        histórico de moderação.
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => handleDeletePost(post)}
                          disabled={isPending}
                        >
                          {isPending ? <PendingSpinner /> : <i className="bi bi-trash3" aria-hidden="true" />} Confirmar
                          exclusão
                        </button>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => setConfirmPostDeleteId(null)}
                          disabled={isPending}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {isReporting && post.canReport ? (
                    <form
                      onSubmit={(event) => handleReportSubmit(event, post)}
                      className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3.5 flex flex-col gap-2.5"
                      aria-label="Denunciar mensagem"
                      noValidate
                    >
                      {reportError ? (
                        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{reportError}</span>
                        </div>
                      ) : null}
                      <label htmlFor={`report-reason-${post.id}`} className="ct-label mb-0">
                        Motivo da denúncia
                      </label>
                      <textarea
                        id={`report-reason-${post.id}`}
                        rows={2}
                        minLength={5}
                        maxLength={FORUM_REASON_MAX}
                        required
                        value={reportReason}
                        onChange={(event) => setReportReason(event.target.value)}
                        className="ct-textarea !min-h-[70px]"
                        placeholder="Explique para a equipe o que há de errado nesta mensagem (5 a 500 caracteres)…"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending}>
                          {isPending ? <PendingSpinner /> : <i className="bi bi-flag" aria-hidden="true" />} Enviar denúncia
                        </button>
                        <button
                          type="button"
                          className="btn-ghost btn-sm"
                          onClick={() => {
                            setReportingPostId(null);
                            setReportError(null);
                          }}
                          disabled={isPending}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Responder */}
      {canReply ? (
        <section className="forum-panel" aria-labelledby="forum-reply-title">
          <div className="forum-panel__head">
            <h2 id="forum-reply-title">Responder</h2>
            <small>BBCode seguro</small>
          </div>
          <form onSubmit={handleReplySubmit} className="flex flex-col gap-3 p-4" noValidate>
            {replyTo ? (
              <div className="forum-toolbar">
                <span className="forum-note">
                  Respondendo à mensagem de <strong className="text-white">{replyTargetName ?? "membro"}</strong>.
                </span>
                <button type="button" className="forum-tool" onClick={clearReplyTarget}>
                  <i className="bi bi-x" aria-hidden="true" /> Cancelar resposta direcionada
                </button>
              </div>
            ) : null}
            {replyError ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{replyError}</span>
              </div>
            ) : null}
            <BbcodeEditor
              name="body"
              id="forum-reply-body"
              value={replyValue}
              onChange={setReplyValue}
              rows={8}
              maxLength={FORUM_BODY_MAX}
              required
              placeholder="Escreva sua resposta…"
              ariaDescribedBy="forum-reply-help"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="forum-reply-help" className="ct-help !mt-0">
                De 2 a 20.000 caracteres. Aguarde alguns segundos entre mensagens.
              </p>
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-send" aria-hidden="true" />}
                {isPending ? "Enviando…" : "Enviar resposta"}
              </button>
            </div>
          </form>
        </section>
      ) : replyBlockedReason ? (
        <p className="forum-rules">{replyBlockedReason}</p>
      ) : null}
    </div>
  );
}

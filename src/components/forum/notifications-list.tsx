"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markForumNotificationsReadAction } from "@/app/(app)/inicio/forum/actions";
import { PendingSpinner } from "@/components/admin/admin-ui";
import { ForumAvatar, ForumRoleMark } from "@/components/forum/forum-ui";
import { FORUM_NOTIFICATION_LABELS, forumTopicHref, type ForumNotificationView } from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";

interface ForumNotificationsListProps {
  notifications: ForumNotificationView[];
}

/** Lista de notificações do fórum com ação de marcar como lida. */
export function ForumNotificationsList({ notifications }: ForumNotificationsListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const unread = notifications.filter((item) => !item.readAt).length;

  function markOne(id: string) {
    setError(null);
    setMessage(null);
    setBusyId(id);
    startTransition(async () => {
      const result = await markForumNotificationsReadAction(id);
      setBusyId(null);
      if (result.ok) {
        setMessage(result.message ?? "Notificação marcada como lida.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  function markAll() {
    setError(null);
    setMessage(null);
    setBusyId("all");
    startTransition(async () => {
      const result = await markForumNotificationsReadAction();
      setBusyId(null);
      if (result.ok) {
        setMessage(result.message ?? "Notificações marcadas como lidas.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--text-muted)]">
          {notifications.length === 1 ? "1 notificação" : `${notifications.length} notificações`}
          {unread > 0 ? ` · ${unread} ${unread === 1 ? "não lida" : "não lidas"}` : " · todas lidas"}
        </p>
        {unread > 0 ? (
          <button
            type="button"
            className="forum-btn forum-btn--ghost"
            onClick={markAll}
            disabled={isPending}
            aria-busy={isPending && busyId === "all"}
          >
            {isPending && busyId === "all" ? <PendingSpinner /> : <i className="bi bi-check2-all" aria-hidden="true" />}
            Marcar todas como lidas
          </button>
        ) : null}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {notifications.length === 0 ? (
        <div className="forum-panel">
          <p className="forum-table__empty">
            Você ainda não tem notificações. Elas aparecem quando alguém responde à sua mensagem ou a um tópico que
            você acompanha.
          </p>
        </div>
      ) : (
        <ul className="forum-panel divide-y divide-[var(--border-subtle)]">
          {notifications.map((item) => {
            const unreadItem = !item.readAt;
            const busy = isPending && busyId === item.id;
            return (
              <li
                key={item.id}
                className={unreadItem ? "flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between" : "flex flex-col gap-2 px-4 py-3 opacity-80 sm:flex-row sm:items-start sm:justify-between"}
                style={unreadItem ? { background: "rgba(0, 229, 255, 0.04)" } : undefined}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <ForumAvatar author={item.actor} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm leading-snug text-white">
                      {item.actor ? (
                        <span className="inline-flex flex-wrap items-center gap-1 font-semibold">
                          {item.actor.full_name}
                          <ForumRoleMark profileType={item.actor.profile_type} />
                        </span>
                      ) : (
                        <span className="font-semibold text-[var(--text-subtle)]">Conta removida</span>
                      )}{" "}
                      <span className="text-[var(--text-muted)]">{FORUM_NOTIFICATION_LABELS[item.type]}</span>
                    </p>
                    <p className="mt-1 text-sm">
                      <Link
                        href={`${forumTopicHref(item.topicId, item.postId)}#post-${item.postId}`}
                        className="font-semibold text-[var(--brand-primary)] hover:underline"
                      >
                        {item.topicTitle}
                      </Link>
                    </p>
                    <p className="mt-1 font-code text-[0.7rem] text-[var(--text-subtle)]">
                      {formatDateTimeBR(item.createdAt)}
                      {unreadItem ? " · não lida" : ""}
                    </p>
                  </div>
                </div>
                {unreadItem ? (
                  <button
                    type="button"
                    className="forum-tool shrink-0 self-start"
                    onClick={() => markOne(item.id)}
                    disabled={isPending}
                    aria-busy={busy}
                  >
                    {busy ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}{" "}
                    Marcar como lida
                  </button>
                ) : (
                  <span className="forum-badge forum-badge--muted shrink-0 self-start">Lida</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { markAllNoticesReadAction, markNoticeReadAction } from "@/app/(app)/inicio/avisos/actions";

export interface NoticeItem {
  id: string;
  title: string;
  contentHtml: string;
  createdAt: string;
  read: boolean;
}

export function NoticesClient({ notices }: { notices: NoticeItem[] }) {
  const [readIds, setReadIds] = useState<Set<string>>(
    () => new Set(notices.filter((notice) => notice.read).map((notice) => notice.id)),
  );
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isMarkingAll, startMarkingAll] = useTransition();

  const isRead = useCallback((notice: NoticeItem) => notice.read || readIds.has(notice.id), [readIds]);
  const unreadCount = notices.reduce((count, notice) => (isRead(notice) ? count : count + 1), 0);

  const markRead = useCallback(
    (noticeId: string) => {
      if (readIds.has(noticeId)) return;
      setReadIds((current) => {
        if (current.has(noticeId)) return current;
        const next = new Set(current);
        next.add(noticeId);
        return next;
      });
      setError(null);
      startTransition(async () => {
        const result = await markNoticeReadAction(noticeId);
        if (!result.ok) {
          setReadIds((current) => {
            const next = new Set(current);
            next.delete(noticeId);
            return next;
          });
          setError(result.message);
        }
      });
    },
    [readIds],
  );

  const toggleExpanded = useCallback(
    (notice: NoticeItem) => {
      setExpanded((current) => {
        const next = new Set(current);
        if (next.has(notice.id)) next.delete(notice.id);
        else next.add(notice.id);
        return next;
      });
      if (!isRead(notice)) {
        markRead(notice.id);
      }
    },
    [isRead, markRead],
  );

  // Deep link #aviso-{id}: expande, marca como lido e rola até o card.
  useEffect(() => {
    const openFromHash = () => {
      const hash = window.location.hash;
      const match = /^#aviso-([0-9a-fA-F-]{36})$/.exec(hash);
      if (!match) return;
      const id = match[1];
      const notice = notices.find((item) => item.id === id);
      if (!notice) return;
      setExpanded((current) => {
        if (current.has(id)) return current;
        const next = new Set(current);
        next.add(id);
        return next;
      });
      if (!notice.read && !readIds.has(id)) markRead(id);
      window.setTimeout(() => {
        document.getElementById(`aviso-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [notices, markRead, readIds]);

  function handleMarkAll() {
    setMessage(null);
    setError(null);
    startMarkingAll(async () => {
      const result = await markAllNoticesReadAction();
      if (result.ok) {
        setReadIds(new Set(notices.map((notice) => notice.id)));
        setMessage(result.message ?? "Avisos marcados como lidos.");
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Avisos</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Comunicados da comunidade</p>
        </div>
        <button
          type="button"
          className="btn-cta-secondary btn-sm self-start sm:self-auto"
          onClick={handleMarkAll}
          disabled={unreadCount === 0 || isMarkingAll || isPending}
          aria-busy={isMarkingAll}
        >
          <i className={`bi ${isMarkingAll ? "bi-hourglass-split" : "bi-check2-all"}`} aria-hidden="true" />
          {isMarkingAll ? "Marcando…" : "Marcar todas como lidas"}
        </button>
      </header>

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

      {notices.length === 0 ? (
        <div className="ct-card ct-card-pad text-center">
          <i className="bi bi-bell-slash text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">Nenhum aviso ativo no momento.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {notices.map((notice) => {
            const read = isRead(notice);
            const open = expanded.has(notice.id);
            const contentId = `aviso-conteudo-${notice.id}`;
            return (
              <article
                key={notice.id}
                id={`aviso-${notice.id}`}
                className="ct-card ct-card-pad flex flex-col gap-3 scroll-mt-24"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    {!read ? (
                      <p className="mb-1.5 flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-wider text-red-300">
                        <span className="notice-dot" aria-hidden="true" />
                        Novo
                      </p>
                    ) : null}
                    <h2 className="font-title text-lg font-bold leading-snug text-white">{notice.title}</h2>
                    <p className="mt-1 font-code text-[0.7rem] text-[var(--text-subtle)]">{notice.createdAt}</p>
                  </div>
                  {!read ? (
                    <button
                      type="button"
                      className="btn-ghost btn-sm shrink-0"
                      onClick={() => markRead(notice.id)}
                      disabled={isPending}
                    >
                      <i className="bi bi-check2" aria-hidden="true" />
                      Marcar como lido
                    </button>
                  ) : null}
                </div>

                <div
                  id={contentId}
                  className={`rich-content ${open ? "" : "clamp-3"}`}
                  dangerouslySetInnerHTML={{ __html: notice.contentHtml }}
                />

                <div>
                  <button
                    type="button"
                    className="btn-cta-secondary btn-sm"
                    aria-expanded={open}
                    aria-controls={contentId}
                    onClick={() => toggleExpanded(notice)}
                  >
                    <i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
                    {open ? "Recolher aviso" : "Ler aviso"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

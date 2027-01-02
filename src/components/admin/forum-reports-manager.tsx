"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resolveForumReportAction } from "@/app/(app)/admin/forum/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { FORUM_BASE, forumTopicHref, type ForumReportView } from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";

interface ForumReportsManagerProps {
  reports: ForumReportView[];
  canUpdate: boolean;
  filter: string;
}

/** Lista administrativa de denúncias do fórum com resolução/reabertura. */
export function ForumReportsManager({ reports, canUpdate, filter }: ForumReportsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleStatus(reportId: string, status: "aberta" | "resolvida") {
    setMessage(null);
    setError(null);
    setBusyId(reportId);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("report_id", reportId);
      formData.set("status", status);
      const result = await resolveForumReportAction(null, formData);
      setBusyId(null);
      if (result.ok) {
        setMessage(result.message ?? (status === "resolvida" ? "Denúncia resolvida." : "Denúncia reaberta."));
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const emptyTitle =
    filter === "aberta"
      ? "Nenhuma denúncia aberta"
      : filter === "resolvida"
        ? "Nenhuma denúncia resolvida"
        : "Nenhuma denúncia registrada";

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[var(--text-muted)]">
        {reports.length === 1 ? "1 denúncia" : `${reports.length} denúncias`} nesta lista
      </p>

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

      {reports.length === 0 ? (
        <AdminEmptyState
          icon="bi-flag"
          title={emptyTitle}
          description={
            filter === "aberta"
              ? "Quando um membro denunciar uma mensagem, ela aparecerá aqui para análise."
              : "Ajuste o filtro para ver as outras denúncias."
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report) => {
            const busy = isPending && busyId === report.id;
            const resolved = report.status === "resolvida";
            const postHref =
              report.topicId && report.postId
                ? `${forumTopicHref(report.topicId, report.postId)}#post-${report.postId}`
                : null;
            return (
              <li key={report.id} className="ct-card ct-card-pad">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            resolved
                              ? "forum-badge forum-badge--solved"
                              : "forum-badge forum-badge--announcement"
                          }
                        >
                          <i
                            className={resolved ? "bi bi-check-circle-fill" : "bi bi-flag-fill"}
                            aria-hidden="true"
                          />
                          {resolved ? "Resolvida" : "Aberta"}
                        </span>
                        <span className="forum-table__muted font-code text-[0.72rem]">
                          Denúncia de {formatDateTimeBR(report.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        <strong className="text-white">Denunciante:</strong>{" "}
                        {report.reporterName}
                        {" · "}
                        <strong className="text-white">Autor da mensagem:</strong>{" "}
                        {report.postAuthorName ?? "Conta removida"}
                        {report.postAuthorId ? (
                          <>
                            {" "}
                            <Link
                              href={`${FORUM_BASE}/membros/${report.postAuthorId}`}
                              className="text-[var(--brand-primary)] hover:underline"
                            >
                              ver perfil
                            </Link>
                          </>
                        ) : null}
                      </p>
                    </div>
                    {canUpdate ? (
                      resolved ? (
                        <button
                          type="button"
                          className="forum-tool shrink-0"
                          onClick={() => handleStatus(report.id, "aberta")}
                          disabled={isPending}
                          aria-busy={busy}
                        >
                          {busy ? <PendingSpinner /> : <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />}{" "}
                          Reabrir
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="forum-btn shrink-0 !py-1.5 !text-[0.78rem]"
                          onClick={() => handleStatus(report.id, "resolvida")}
                          disabled={isPending}
                          aria-busy={busy}
                        >
                          {busy ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />} Marcar como
                          resolvida
                        </button>
                      )
                    ) : (
                      <span className="forum-table__muted shrink-0 text-[0.78rem]">
                        Sem permissão para alterar (ação update)
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="ct-label !mb-1 !mt-0">Motivo informado</p>
                    <p className="whitespace-pre-line rounded-lg border border-[var(--border-subtle)] bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white">
                      {report.reason}
                    </p>
                  </div>

                  <div>
                    <p className="ct-label !mb-1 !mt-0">Mensagem denunciada</p>
                    {report.postId && postHref ? (
                      <>
                        <p className="text-sm font-semibold text-white">
                          <i className="bi bi-chat-left-text mr-1 text-[var(--brand-primary)]" aria-hidden="true" />
                          <Link href={postHref} className="hover:text-[var(--brand-primary)] hover:underline">
                            {report.topicTitle ?? "Tópico"}
                          </Link>
                          {report.postHidden ? (
                            <span className="forum-badge forum-badge--hidden ml-2 align-middle">
                              <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculta
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 whitespace-pre-line rounded-lg border border-[var(--border-subtle)] bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-[var(--text-muted)]">
                          {report.postExcerpt ?? "Mensagem não disponível."}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {postHref ? (
                            <Link href={postHref} className="forum-tool">
                              <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Abrir mensagem no tópico
                            </Link>
                          ) : null}
                          {report.topicId ? (
                            <Link href={forumTopicHref(report.topicId)} className="forum-tool">
                              <i className="bi bi-chat-square-text" aria-hidden="true" /> Ver tópico para moderar
                            </Link>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-[var(--text-muted)]">
                        A mensagem denunciada foi excluída definitivamente. A denúncia permanece registrada para
                        histórico.
                      </p>
                    )}
                  </div>

                  {resolved ? (
                    <p className="forum-table__muted text-[0.78rem]">
                      Resolvida por {report.resolverName ?? "Administração"}
                      {report.resolvedAt ? ` em ${formatDateTimeBR(report.resolvedAt)}` : ""}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

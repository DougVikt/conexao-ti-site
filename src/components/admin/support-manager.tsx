"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  deleteSupportMessageAction,
  saveSupportReplyAction,
} from "@/app/(app)/admin/suporte/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateTimeBR } from "@/lib/format";
import {
  SUPPORT_STATUSES,
  SUPPORT_STATUS_LABELS,
  supportCategoryIcon,
  supportCategoryLabel,
  supportStatusPillClass,
} from "@/lib/support";
import type { SupportCategory, SupportStatus } from "@/types/database";

export interface AdminSupportMessageRow {
  id: string;
  profile_id: string | null;
  author_name: string;
  category: SupportCategory;
  message: string;
  status: SupportStatus;
  reply: string | null;
  replied_by_name: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

interface SupportManagerProps {
  messages: AdminSupportMessageRow[];
  canUpdate: boolean;
  canDelete: boolean;
  filter: string;
}

function defaultReplyStatus(status: SupportStatus): SupportStatus {
  return status === "aberto" ? "em_analise" : status;
}

export function SupportManager({ messages, canUpdate, canDelete, filter }: SupportManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(messages);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(messages);
  }, [messages]);

  function openReply(item: AdminSupportMessageRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setEditingId(item.id);
  }

  function closeReply() {
    setEditingId(null);
    setError(null);
    setFieldErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveSupportReplyAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Mensagem atualizada.");
        setEditingId(null);
        router.refresh();
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.message);
      }
    });
  }

  function handleDelete(id: string) {
    setMessage(null);
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteSupportMessageAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        if (editingId === id) setEditingId(null);
        setMessage(result.message ?? "Mensagem excluída.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-[var(--text-muted)]">
        {items.length === 1 ? "1 mensagem" : `${items.length} mensagens`} nesta lista
      </p>

      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && Object.keys(fieldErrors).length === 0 ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-life-preserver"
          title={
            filter === "aguardando"
              ? "Nenhuma mensagem aguardando atendimento"
              : filter === "respondidas"
                ? "Nenhuma mensagem respondida"
                : filter === "arquivadas"
                  ? "Nenhuma mensagem arquivada"
                  : "Nenhuma mensagem de suporte ou feedback"
          }
          description={
            filter === "todas"
              ? "Quando um membro ativo enviar uma mensagem pela página /contato, ela aparecerá aqui."
              : "Ajuste o filtro para ver as demais mensagens."
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => {
            const confirming = confirmDeleteId === item.id;
            const busy = isPending && deletingId === item.id;
            const isEditing = editingId === item.id;
            const hasReply = Boolean(item.reply && item.reply.trim().length > 0);
            return (
              <li key={item.id} className="ct-card ct-card-pad">
                <article aria-labelledby={`support-${item.id}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-alt">
                      <i className={`bi ${supportCategoryIcon(item.category)}`} aria-hidden="true" />{" "}
                      {supportCategoryLabel(item.category)}
                    </span>
                    <span className={supportStatusPillClass(item.status)}>
                      {SUPPORT_STATUS_LABELS[item.status]}
                    </span>
                    <span className="ml-auto font-code text-[0.7rem] text-[var(--text-subtle)]">
                      {formatDateTimeBR(item.created_at)}
                    </span>
                  </div>

                  <p
                    id={`support-${item.id}`}
                    className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-white"
                  >
                    {item.message}
                  </p>

                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    <i className="bi bi-person" aria-hidden="true" /> {item.author_name}
                    {item.profile_id ? " · membro cadastrado" : " · conta removida"}
                    {item.replied_by_name && item.replied_at ? (
                      <>
                        {" "}· respondida por {item.replied_by_name} em {formatDateTimeBR(item.replied_at)}
                      </>
                    ) : null}
                  </p>

                  {hasReply ? (
                    <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-3">
                      <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                        Resposta ao membro
                      </p>
                      <p className="mt-1 text-sm whitespace-pre-line break-words text-[var(--text-main)]">
                        {item.reply}
                      </p>
                    </div>
                  ) : null}

                  {canUpdate || canDelete ? (
                    <div className="mt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button
                            type="button"
                            className="btn-cta-secondary btn-sm"
                            onClick={() => (isEditing ? closeReply() : openReply(item))}
                            disabled={isPending}
                            aria-expanded={isEditing}
                          >
                            <i className="bi bi-reply" aria-hidden="true" />{" "}
                            {isEditing ? "Fechar resposta" : hasReply ? "Editar resposta" : "Responder"}
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => setConfirmDeleteId(item.id)}
                            disabled={busy || confirming}
                            aria-expanded={confirming}
                          >
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                      {confirming ? (
                        <div
                          className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2"
                          role="group"
                          aria-label="Confirmação de exclusão"
                        >
                          <span className="text-xs">
                            Excluir definitivamente esta mensagem? O membro deixa de vê-la em /contato e a ação fica
                            registrada na auditoria (<span className="font-code">support_message.deleted</span>).
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => handleDelete(item.id)}
                              disabled={busy}
                              aria-busy={busy}
                            >
                              {busy ? "Excluindo…" : "Confirmar exclusão"}
                            </button>
                            <button
                              type="button"
                              className="btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={busy}
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {isEditing && canUpdate ? (
                    <section
                      className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-4"
                      aria-label={`Responder mensagem de ${item.author_name}`}
                    >
                      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                        <input type="hidden" name="id" value={item.id} />
                        {error ? (
                          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{error}</span>
                          </div>
                        ) : null}

                        <div>
                          <label htmlFor={`support-status-${item.id}`} className="ct-label">
                            Status
                          </label>
                          <select
                            id={`support-status-${item.id}`}
                            name="status"
                            defaultValue={defaultReplyStatus(item.status)}
                            className="ct-select"
                            aria-invalid={fieldErrors.status ? "true" : undefined}
                          >
                            {SUPPORT_STATUSES.map((value) => (
                              <option key={value} value={value}>
                                {SUPPORT_STATUS_LABELS[value]}
                              </option>
                            ))}
                          </select>
                          {fieldErrors.status ? (
                            <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                              {fieldErrors.status}
                            </p>
                          ) : (
                            <p className="ct-help">
                              “Respondido” exige uma resposta preenchida. “Arquivado” encerra sem notificar o membro.
                            </p>
                          )}
                        </div>

                        <div>
                          <label htmlFor={`support-reply-${item.id}`} className="ct-label">
                            Resposta ao membro
                          </label>
                          <textarea
                            id={`support-reply-${item.id}`}
                            name="reply"
                            rows={4}
                            maxLength={2000}
                            defaultValue={item.reply ?? ""}
                            className="ct-textarea"
                            placeholder="Escreva a resposta que aparecerá em /contato para o membro…"
                            aria-invalid={fieldErrors.reply ? "true" : undefined}
                          />
                          {fieldErrors.reply ? (
                            <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                              {fieldErrors.reply}
                            </p>
                          ) : (
                            <p className="ct-help">
                              Até 2000 caracteres. Ao salvar uma resposta nova, o sistema registra você como respondedor
                              e a data/hora; o aviso por e-mail depende do Resend configurado.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            className="btn-cta-primary btn-sm"
                            disabled={isPending}
                            aria-busy={isPending}
                          >
                            {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                            {isPending ? "Salvando…" : "Salvar resposta"}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={closeReply}
                            disabled={isPending}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    </section>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

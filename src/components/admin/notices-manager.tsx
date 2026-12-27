"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteNoticeAction, saveNoticeAction } from "@/app/(app)/admin/avisos/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateTimeBR, isoToSaoPauloDateTimeLocal } from "@/lib/format";
import { htmlToPlainText } from "@/lib/sanitize";

export interface AdminNoticeRow {
  id: string;
  title: string;
  content: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

interface NoticesManagerProps {
  notices: AdminNoticeRow[];
  todayIso: string;
  defaultExpiresAt: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; notice: AdminNoticeRow };

function isNoticeActive(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() > Date.now();
}

/** Gerenciamento de avisos: TTL obrigatório; lista inclui avisos expirados. */
export function NoticesManager({
  notices,
  todayIso,
  defaultExpiresAt,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
}: NoticesManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(notices);
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create" } : { mode: "closed" },
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(notices);
  }, [notices]);

  const editing = panel.mode === "edit" ? panel.notice : null;

  const activeCount = items.filter((item) => isNoticeActive(item.expires_at)).length;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(notice: AdminNoticeRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", notice });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveNoticeAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Aviso salvo.");
        setPanel({ mode: "closed" });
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
      const result = await deleteNoticeAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Aviso excluído.");
        if (panel.mode === "edit" && panel.notice.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {activeCount} {activeCount === 1 ? "aviso ativo" : "avisos ativos"} · {items.length}{" "}
          {items.length === 1 ? "no total" : "no total (inclui expirados)"}
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo aviso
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
        {error && Object.keys(fieldErrors).length === 0 ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {panel.mode !== "closed" ? (
        <section className="ct-card ct-card-pad" aria-labelledby="notice-form-title">
          <h2 id="notice-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar aviso" : "Novo aviso"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Todo aviso tem expiração obrigatória (padrão: 1 mês). Após expirar, ele some da home, do sino e da central
            dos usuários, mas continua visível aqui para gestão.
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-[1fr_280px]">
              <div>
                <label htmlFor="notice-title" className="ct-label">Título</label>
                <input id="notice-title" name="title" type="text" required maxLength={140} defaultValue={editing?.title ?? ""} className="ct-input" aria-invalid={fieldErrors.title ? "true" : undefined} />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="notice-expires" className="ct-label">Expira em (horário de São Paulo)</label>
                <input
                  id="notice-expires"
                  name="expires_at"
                  type="datetime-local"
                  required
                  min={todayIso}
                  defaultValue={editing ? isoToSaoPauloDateTimeLocal(editing.expires_at) : defaultExpiresAt}
                  className="ct-input"
                  aria-invalid={fieldErrors.expires_at ? "true" : undefined}
                />
                {fieldErrors.expires_at ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.expires_at}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="notice-content" className="ct-label">Conteúdo</label>
              <textarea
                id="notice-content"
                name="content"
                rows={5}
                required
                maxLength={20000}
                defaultValue={editing?.content ?? ""}
                className="ct-textarea font-code text-[0.82rem]"
                placeholder="Escreva o aviso. HTML simples permitido: &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;a href=&quot;https://...&quot;&gt;..."
                aria-invalid={fieldErrors.content ? "true" : undefined}
              />
              <p className="ct-help">
                O HTML é sanitizado no servidor (sem scripts, estilos ou iframes). Tags permitidas: p, br, strong, em, ul,
                ol, li, a, h2-h4, blockquote, code, pre.
              </p>
              {fieldErrors.content ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.content}</p> : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Publicar aviso"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <AdminEmptyState icon="bi-megaphone" title="Nenhum aviso cadastrado" description="Publique um aviso para aparecer no topo da home logada e no sino dos membros." />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Aviso</th>
                <th>Status</th>
                <th>Expira em</th>
                <th>Criado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((notice) => {
                const active = isNoticeActive(notice.expires_at);
                const confirming = confirmDeleteId === notice.id;
                const busy = isPending && deletingId === notice.id;
                return (
                  <tr key={notice.id}>
                    <td className="min-w-[240px]">
                      <p className="font-semibold text-white">{notice.title}</p>
                      <p className="clamp-2 mt-0.5 text-xs text-[var(--text-muted)]">{htmlToPlainText(notice.content)}</p>
                    </td>
                    <td>
                      <span className={active ? "pill pill-success" : "pill pill-danger"}>{active ? "Ativo" : "Expirado"}</span>
                    </td>
                    <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">{formatDateTimeBR(notice.expires_at)}</td>
                    <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">{formatDateTimeBR(notice.created_at)}</td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(notice)} disabled={isPending}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmDeleteId(notice.id)} disabled={busy || confirming} aria-expanded={confirming}>
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                      {confirming ? (
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">Excluir o aviso “{notice.title}”? As leituras registradas também são removidas.</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(notice.id)} disabled={busy} aria-busy={busy}>
                              {busy ? "Excluindo…" : "Confirmar exclusão"}
                            </button>
                            <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)} disabled={busy}>Cancelar</button>
                          </div>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteChannelAction, saveChannelAction } from "@/app/(app)/admin/canais/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";

export interface AdminChannelRow {
  id: string;
  name: string;
  handle: string | null;
  url: string;
  icon: string | null;
  badge: string | null;
  description: string | null;
  cta: string | null;
  display_order: number;
  is_active: boolean;
}

interface ChannelsManagerProps {
  channels: AdminChannelRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; channel: AdminChannelRow };

const ICON_SUGGESTIONS = ["bi-instagram", "bi-linkedin", "bi-discord", "bi-whatsapp", "bi-journal-bookmark", "bi-github"];

export function ChannelsManager({ channels, canCreate, canUpdate, canDelete, initialCreateOpen }: ChannelsManagerProps) {
  const router = useRouter();
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create" } : { mode: "closed" },
  );
  const [items, setItems] = useState(channels);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(channels);
  }, [channels]);

  const editing = panel.mode === "edit" ? panel.channel : null;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(channel: AdminChannelRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", channel });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveChannelAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Canal salvo.");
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
      const result = await deleteChannelAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Canal excluído.");
        if (panel.mode === "edit" && panel.channel.id === id) setPanel({ mode: "closed" });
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
          {items.length === 1 ? "1 canal cadastrado" : `${items.length} canais cadastrados`}
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo canal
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
        <section className="ct-card ct-card-pad" aria-labelledby="channel-form-title">
          <h2 id="channel-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar canal" : "Novo canal"}
          </h2>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="channel-name" className="ct-label">Nome</label>
                <input id="channel-name" name="name" type="text" required maxLength={100} defaultValue={editing?.name ?? ""} className="ct-input" aria-invalid={fieldErrors.name ? "true" : undefined} />
                {fieldErrors.name ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.name}</p> : null}
              </div>
              <div>
                <label htmlFor="channel-handle" className="ct-label">Identificador <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="channel-handle" name="handle" type="text" maxLength={100} defaultValue={editing?.handle ?? ""} className="ct-input" placeholder="@conexaoti_" aria-invalid={fieldErrors.handle ? "true" : undefined} />
                {fieldErrors.handle ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.handle}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="channel-url" className="ct-label">Endereço (URL)</label>
                <input id="channel-url" name="url" type="text" required maxLength={500} defaultValue={editing?.url ?? ""} className="ct-input" placeholder="https://... ou /biblioteca" aria-invalid={fieldErrors.url ? "true" : undefined} />
                {fieldErrors.url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.url}</p> : <p className="ct-help">Aceita https:// (abre em nova aba) ou caminho interno começando com /.</p>}
              </div>
              <div>
                <label htmlFor="channel-icon" className="ct-label">Ícone (Bootstrap Icons)</label>
                <input id="channel-icon" name="icon" type="text" list="channel-icon-list" maxLength={60} defaultValue={editing?.icon ?? ""} className="ct-input" placeholder="bi-instagram" aria-invalid={fieldErrors.icon ? "true" : undefined} />
                <datalist id="channel-icon-list">
                  {ICON_SUGGESTIONS.map((icon) => <option key={icon} value={icon} />)}
                </datalist>
                {fieldErrors.icon ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.icon}</p> : null}
              </div>
              <div>
                <label htmlFor="channel-badge" className="ct-label">Tagline <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="channel-badge" name="badge" type="text" maxLength={80} defaultValue={editing?.badge ?? ""} className="ct-input" aria-invalid={fieldErrors.badge ? "true" : undefined} />
                {fieldErrors.badge ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.badge}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="channel-description" className="ct-label">Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="channel-description" name="description" rows={2} maxLength={500} defaultValue={editing?.description ?? ""} className="ct-textarea" aria-invalid={fieldErrors.description ? "true" : undefined} />
                {fieldErrors.description ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.description}</p> : null}
              </div>
              <div>
                <label htmlFor="channel-cta" className="ct-label">Texto do botão <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="channel-cta" name="cta" type="text" maxLength={80} defaultValue={editing?.cta ?? ""} className="ct-input" placeholder="Seguir no Instagram" aria-invalid={fieldErrors.cta ? "true" : undefined} />
                {fieldErrors.cta ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.cta}</p> : null}
              </div>
              <div>
                <label htmlFor="channel-order" className="ct-label">Ordem</label>
                <input id="channel-order" name="display_order" type="number" min={0} max={999} defaultValue={editing?.display_order ?? 0} className="ct-input" aria-invalid={fieldErrors.display_order ? "true" : undefined} />
                {fieldErrors.display_order ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.display_order}</p> : null}
              </div>
            </div>

            <label className="ct-check">
              <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} />
              <span>Ativo (exibido na home e na navbar)</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar canal"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <AdminEmptyState icon="bi-broadcast-pin" title="Nenhum canal cadastrado" description="Crie o primeiro canal oficial para exibir na home." />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Ordem</th>
                <th>Canal</th>
                <th>Endereço</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((channel) => {
                const confirming = confirmDeleteId === channel.id;
                const busy = isPending && deletingId === channel.id;
                return (
                  <tr key={channel.id}>
                    <td className="font-code text-xs text-[var(--text-subtle)]">{channel.display_order}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <i className={`bi ${channel.icon ?? "bi-link-45deg"} text-[var(--brand-primary)]`} aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-white">{channel.name}</p>
                          {channel.handle || channel.badge ? (
                            <p className="text-xs text-[var(--text-subtle)]">{[channel.handle, channel.badge].filter(Boolean).join(" · ")}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[260px] break-all font-code text-xs text-[var(--text-muted)]">{channel.url}</td>
                    <td>
                      <span className={channel.is_active ? "pill pill-success" : "pill"}>{channel.is_active ? "Ativo" : "Inativo"}</span>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(channel)} disabled={isPending}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmDeleteId(channel.id)} disabled={busy || confirming} aria-expanded={confirming}>
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                      {confirming ? (
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">Excluir o canal “{channel.name}”? Ele sai da home imediatamente.</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(channel.id)} disabled={busy} aria-busy={busy}>
                              {busy ? "Excluindo…" : "Confirmar exclusão"}
                            </button>
                            <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)} disabled={busy}>
                              Cancelar
                            </button>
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

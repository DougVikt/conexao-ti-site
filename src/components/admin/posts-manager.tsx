"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { savePostAction, softDeletePostAction } from "@/app/(app)/admin/posts/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateTimeBR } from "@/lib/format";
import { uploadAdminImage } from "@/lib/upload-client";

export interface AdminPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string | null;
  deleted_at: string | null;
  updated_at: string;
  created_at: string;
}

interface PostsManagerProps {
  posts: AdminPostRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
  filter: string;
  activeCount: number;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; post: AdminPostRow };

export function PostsManager({
  posts,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
  filter,
  activeCount,
}: PostsManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(posts);
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create" } : { mode: "closed" },
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setItems(posts);
  }, [posts]);

  const editing = panel.mode === "edit" ? panel.post : null;
  const nearLimit = activeCount >= 45;

  function resetCover(url: string | null) {
    setCoverUrl(url);
    setCoverError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    resetCover(null);
    setPanel({ mode: "create" });
  }

  function openEdit(post: AdminPostRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    resetCover(post.cover_image_url);
    setPanel({ mode: "edit", post });
  }

  async function handleCoverChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverBusy(true);
    setCoverError(null);
    const result = await uploadAdminImage(file, "posts");
    setCoverBusy(false);
    if (result.ok) {
      setCoverUrl(result.url);
    } else {
      setCoverError(result.message);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await savePostAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Post salvo.");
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
      const result = await softDeletePostAction(id);
      setDeletingId(null);
      if (result.ok) {
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Post excluído.");
        if (panel.mode === "edit" && panel.post.id === id) setPanel({ mode: "closed" });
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
          {activeCount}/50 posts ativos
          {nearLimit ? (
            <span className="ml-2 text-amber-300">
              <i className="bi bi-exclamation-triangle" aria-hidden="true" /> perto do limite
            </span>
          ) : null}
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo post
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
        <section className="ct-card ct-card-pad" aria-labelledby="post-form-title">
          <h2 id="post-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar post" : "Novo post"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Rascunhos ficam visíveis só aqui. Ao publicar, o post aparece na home e na área logada.
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <input type="hidden" name="cover_image_url" value={coverUrl ?? ""} />
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <div>
                <label htmlFor="post-title" className="ct-label">Título</label>
                <input
                  id="post-title"
                  name="title"
                  type="text"
                  required
                  maxLength={160}
                  defaultValue={editing?.title ?? ""}
                  className="ct-input"
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="post-status" className="ct-label">Status</label>
                <select
                  id="post-status"
                  name="status"
                  defaultValue={editing ? (editing.published_at ? "publicado" : "rascunho") : "rascunho"}
                  className="ct-select"
                >
                  <option value="rascunho">Rascunho</option>
                  <option value="publicado">Publicado</option>
                </select>
                {fieldErrors.status ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.status}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="post-excerpt" className="ct-label">
                Resumo <span className="font-normal text-[var(--text-subtle)]">(opcional, exibido na home)</span>
              </label>
              <textarea
                id="post-excerpt"
                name="excerpt"
                rows={2}
                maxLength={300}
                defaultValue={editing?.excerpt ?? ""}
                className="ct-textarea"
                aria-invalid={fieldErrors.excerpt ? "true" : undefined}
              />
              {fieldErrors.excerpt ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.excerpt}</p> : null}
            </div>

            <div>
              <label htmlFor="post-content" className="ct-label">Conteúdo</label>
              <textarea
                id="post-content"
                name="content"
                rows={9}
                required
                maxLength={50000}
                defaultValue={editing?.content ?? ""}
                className="ct-textarea font-code text-[0.82rem]"
                placeholder="Escreva o conteúdo. HTML simples permitido: <p>, <strong>, <em>, <ul>, <li>, <a href=&quot;https://...&quot;>, <h2>-<h4>, <blockquote>, <code>, <pre>."
                aria-invalid={fieldErrors.content ? "true" : undefined}
              />
              <p className="ct-help">
                HTML sanitizado no servidor (sem scripts, estilos ou iframes). Tags permitidas: p, br, strong, em, ul, ol,
                li, a, h2-h4, blockquote, code, pre.
              </p>
              {fieldErrors.content ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.content}</p> : null}
            </div>

            <fieldset>
              <legend className="ct-label">Imagem de capa (opcional)</legend>
              <div className="mt-2 flex flex-wrap items-start gap-4">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt="Pré-visualização da capa"
                    className="h-24 w-40 rounded-lg border border-[var(--border-subtle)] object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-40 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-subtle)]">
                    Sem capa
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <input
                    ref={fileInputRef}
                    id="post-cover-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverChange}
                    disabled={coverBusy}
                    className="text-xs text-[var(--text-muted)] file:mr-2 file:rounded-lg file:border-0 file:bg-[var(--bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <p className="ct-help !mt-0">
                    JPG, PNG ou WebP até 5 MB. A imagem é convertida para WebP (máx. 1200 px, alvo ≤ 150 KB).
                  </p>
                  {coverBusy ? (
                    <p className="text-xs text-[var(--brand-primary)]">
                      <PendingSpinner /> Enviando e otimizando imagem…
                    </p>
                  ) : null}
                  {coverError ? <p className="text-[0.8rem] text-red-300" role="alert">{coverError}</p> : null}
                  {coverUrl ? (
                    <button type="button" className="btn-ghost btn-sm self-start" onClick={() => resetCover(null)} disabled={coverBusy}>
                      <i className="bi bi-x-lg" aria-hidden="true" /> Remover capa
                    </button>
                  ) : null}
                </div>
              </div>
              {fieldErrors.cover_image_url ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.cover_image_url}</p>
              ) : null}
            </fieldset>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="btn-cta-primary btn-sm"
                disabled={isPending || coverBusy}
                aria-busy={isPending}
              >
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Salvar post"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-file-earmark-richtext"
          title={filter === "excluidos" ? "Nenhum post excluído" : "Nenhum post nesta lista"}
          description="Crie um post ou mude o filtro para visualizar outros registros."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Status</th>
                <th>Publicado em</th>
                <th>Atualizado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((post) => {
                const deleted = Boolean(post.deleted_at);
                const published = Boolean(post.published_at);
                const confirming = confirmDeleteId === post.id;
                const busy = isPending && deletingId === post.id;
                return (
                  <tr key={post.id}>
                    <td className="min-w-[280px]">
                      <div className="flex items-start gap-3">
                        {post.cover_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.cover_image_url}
                            alt=""
                            className="h-12 w-20 shrink-0 rounded-md border border-[var(--border-subtle)] object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-semibold text-white">{post.title}</p>
                          {post.excerpt ? (
                            <p className="clamp-2 mt-0.5 text-xs text-[var(--text-muted)]">{post.excerpt}</p>
                          ) : null}
                          <p className="mt-0.5 font-code text-[0.65rem] text-[var(--text-subtle)]">/{post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      {deleted ? (
                        <span className="pill pill-danger">Excluído</span>
                      ) : published ? (
                        <span className="pill pill-success">Publicado</span>
                      ) : (
                        <span className="pill pill-warn">Rascunho</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                      {post.published_at ? formatDateTimeBR(post.published_at) : "—"}
                    </td>
                    <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                      {formatDateTimeBR(post.updated_at)}
                    </td>
                    <td>
                      {!deleted ? (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canUpdate ? (
                              <button
                                type="button"
                                className="btn-cta-secondary btn-sm"
                                onClick={() => openEdit(post)}
                                disabled={isPending}
                              >
                                <i className="bi bi-pencil" aria-hidden="true" /> Editar
                              </button>
                            ) : null}
                            {canDelete ? (
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => setConfirmDeleteId(post.id)}
                                disabled={busy || confirming}
                                aria-expanded={confirming}
                              >
                                <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                              </button>
                            ) : null}
                          </div>
                          {confirming ? (
                            <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                              <span className="text-xs">
                                Excluir “{post.title}”? A exclusão é lógica: o post some do site, mas fica no histórico
                                para auditoria.
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  onClick={() => handleDelete(post.id)}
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
                        </>
                      ) : (
                        <span className="text-xs text-[var(--text-subtle)]">Sem ações</span>
                      )}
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

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import {
  deleteLibraryFileAction,
  deleteLibraryItemAction,
  saveLibraryItemAction,
} from "@/app/(app)/admin/biblioteca/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatBytes } from "@/lib/format";
import { uploadLibraryFile, type UploadedLibraryFile } from "@/lib/upload-client";

export interface AdminLibraryFileRow {
  id: string;
  library_item_id: string;
  title: string;
  original_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  display_order: number;
}

export interface AdminLibraryItemRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  display_order: number;
  files: AdminLibraryFileRow[];
}

interface LibraryManagerProps {
  items: AdminLibraryItemRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
  b2Configured: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; item: AdminLibraryItemRow };

function fileIcon(mime: string | null, name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const value = `${mime ?? ""} ${ext}`.toLowerCase();
  if (value.includes("pdf")) return "bi-file-earmark-pdf";
  if (/(zip|rar|7z)/.test(value)) return "bi-file-earmark-zip";
  if (/(png|jpg|jpeg|webp|image)/.test(value)) return "bi-file-earmark-image";
  if (/(mp4|video)/.test(value)) return "bi-file-earmark-play";
  if (/(mp3|audio)/.test(value)) return "bi-file-earmark-music";
  if (/(xls|csv|sheet)/.test(value)) return "bi-file-earmark-spreadsheet";
  if (/(ppt|presentation)/.test(value)) return "bi-file-earmark-slides";
  if (/(doc|txt|md|text)/.test(value)) return "bi-file-earmark-text";
  return "bi-file-earmark";
}

export function LibraryManager({
  items,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
  b2Configured,
}: LibraryManagerProps) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create" } : { mode: "closed" },
  );
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [uploadItemId, setUploadItemId] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setList(items);
  }, [items]);

  const editing = panel.mode === "edit" ? panel.item : null;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteItemId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(item: AdminLibraryItemRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteItemId(null);
    setPanel({ mode: "edit", item });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveLibraryItemAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Item salvo.");
        setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.message);
      }
    });
  }

  function handleDeleteItem(id: string) {
    setMessage(null);
    setError(null);
    setDeletingKey(`item:${id}`);
    startTransition(async () => {
      const result = await deleteLibraryItemAction(id);
      setDeletingKey(null);
      if (result.ok) {
        setList((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteItemId(null);
        setMessage(result.message ?? "Item excluído.");
        if (panel.mode === "edit" && panel.item.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  function handleDeleteFile(fileId: string) {
    setMessage(null);
    setError(null);
    setDeletingKey(`file:${fileId}`);
    startTransition(async () => {
      const result = await deleteLibraryFileAction(fileId);
      setDeletingKey(null);
      if (result.ok) {
        setList((current) =>
          current.map((item) => ({
            ...item,
            files: item.files.filter((file) => file.id !== fileId),
          })),
        );
        setConfirmDeleteFileId(null);
        setMessage(result.message ?? "Arquivo excluído.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  function openUpload(itemId: string) {
    setUploadItemId(itemId);
    setUploadTitle("");
    setUploadError(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadItemId) return;
    const form = event.currentTarget;
    const fileInput = fileRef.current;
    const file = fileInput?.files?.[0];
    if (!file) {
      setUploadError("Selecione um arquivo para enviar.");
      return;
    }
    setUploadError(null);
    setUploadBusy(true);
    const itemId = uploadItemId;
    const title = uploadTitle;
    void (async () => {
      const result = await uploadLibraryFile({ file, libraryItemId: itemId, title });
      setUploadBusy(false);
      if (result.ok) {
        const uploaded: UploadedLibraryFile = result.file;
        setList((current) =>
          current.map((item) =>
            item.id === itemId ? { ...item, files: [...item.files, uploaded] } : item,
          ),
        );
        setMessage("Arquivo enviado para o Backblaze B2 e cadastrado.");
        setUploadItemId(null);
        setUploadTitle("");
        if (fileInput) fileInput.value = "";
        form.reset();
        router.refresh();
      } else {
        setUploadError(result.message);
      }
    })();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {list.length === 1 ? "1 item" : `${list.length} itens`} ·{" "}
          {list.reduce((total, item) => total + item.files.length, 0)} arquivos no B2 privado
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo item
          </button>
        ) : null}
      </div>

      {!b2Configured ? (
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="status">
          <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            O Backblaze B2 ainda não está configurado neste ambiente (variáveis B2_*). Os itens podem ser gerenciados,
            mas o envio de arquivos ficará indisponível até configurar as credenciais.
          </span>
        </div>
      ) : null}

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
        <section className="ct-card ct-card-pad" aria-labelledby="library-item-form-title">
          <h2 id="library-item-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar item da biblioteca" : "Novo item da biblioteca"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Os itens são a vitrine pública (matérias/pastas). Os arquivos reais ficam no Backblaze B2 privado e só
            aparecem para membros ativos.
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-[1fr_1fr_140px]">
              <div>
                <label htmlFor="library-title" className="ct-label">Título</label>
                <input id="library-title" name="title" type="text" required maxLength={120} defaultValue={editing?.title ?? ""} className="ct-input" aria-invalid={fieldErrors.title ? "true" : undefined} />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="library-slug" className="ct-label">Slug <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="library-slug" name="slug" type="text" maxLength={120} defaultValue={editing?.slug ?? ""} className="ct-input font-code text-sm" placeholder="gerado-automaticamente" aria-invalid={fieldErrors.slug ? "true" : undefined} />
                {fieldErrors.slug ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.slug}</p> : null}
              </div>
              <div>
                <label htmlFor="library-order" className="ct-label">Ordem</label>
                <input id="library-order" name="display_order" type="number" min={0} max={999} defaultValue={editing?.display_order ?? 0} className="ct-input" aria-invalid={fieldErrors.display_order ? "true" : undefined} />
                {fieldErrors.display_order ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.display_order}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="library-description" className="ct-label">Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
              <textarea id="library-description" name="description" rows={2} maxLength={600} defaultValue={editing?.description ?? ""} className="ct-textarea" aria-invalid={fieldErrors.description ? "true" : undefined} />
              {fieldErrors.description ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.description}</p> : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar item"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {list.length === 0 ? (
        <AdminEmptyState icon="bi-journal-bookmark" title="Nenhum item na biblioteca" description="Crie o primeiro item da vitrine para depois anexar arquivos no B2." />
      ) : (
        <div className="flex flex-col gap-4">
          {list.map((item) => {
            const confirmingItem = confirmDeleteItemId === item.id;
            const deletingItem = isPending && deletingKey === `item:${item.id}`;
            const uploading = uploadItemId === item.id;
            return (
              <section key={item.id} className="ct-card ct-card-pad" aria-labelledby={`lib-item-${item.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                      Ordem {item.display_order} · /{item.slug}
                    </p>
                    <h2 id={`lib-item-${item.id}`} className="mt-0.5 font-title text-base font-bold text-white">
                      {item.title}
                    </h2>
                    {item.description ? (
                      <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">{item.description}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {canCreate ? (
                      <button
                        type="button"
                        className="btn-cta-primary btn-sm"
                        onClick={() => openUpload(item.id)}
                        disabled={uploadBusy}
                        aria-expanded={uploading}
                      >
                        <i className="bi bi-cloud-arrow-up" aria-hidden="true" /> Enviar arquivo
                      </button>
                    ) : null}
                    {canUpdate ? (
                      <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(item)} disabled={isPending}>
                        <i className="bi bi-pencil" aria-hidden="true" /> Editar item
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => setConfirmDeleteItemId(item.id)}
                        disabled={deletingItem || confirmingItem}
                        aria-expanded={confirmingItem}
                      >
                        <i className="bi bi-trash3" aria-hidden="true" /> Excluir item
                      </button>
                    ) : null}
                  </div>
                </div>

                {confirmingItem ? (
                  <div className="ct-alert ct-alert-warn mt-3 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão do item">
                    <span className="text-xs">
                      Excluir o item “{item.title}” e seus {item.files.length} arquivo(s)? Os objetos também são removidos
                      do Backblaze B2.
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" className="btn-danger btn-sm" onClick={() => handleDeleteItem(item.id)} disabled={deletingItem} aria-busy={deletingItem}>
                        {deletingItem ? "Excluindo…" : "Confirmar exclusão"}
                      </button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteItemId(null)} disabled={deletingItem}>Cancelar</button>
                    </div>
                  </div>
                ) : null}

                {uploading ? (
                  <form onSubmit={handleUpload} className="mt-4 flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3.5" noValidate>
                    <p className="font-title text-sm font-bold text-white">Enviar arquivo para “{item.title}”</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`upload-title-${item.id}`} className="ct-label">Título exibido do arquivo</label>
                        <input
                          id={`upload-title-${item.id}`}
                          type="text"
                          required
                          maxLength={140}
                          value={uploadTitle}
                          onChange={(event) => setUploadTitle(event.target.value)}
                          className="ct-input"
                          placeholder="Ex.: Resumo de Lógica — Aula 1"
                        />
                      </div>
                      <div>
                        <label htmlFor={`upload-file-${item.id}`} className="ct-label">Arquivo (até 25 MB)</label>
                        <input
                          ref={fileRef}
                          id={`upload-file-${item.id}`}
                          type="file"
                          required
                          disabled={uploadBusy}
                          className="block w-full text-xs text-[var(--text-muted)] file:mr-2 file:rounded-lg file:border-0 file:bg-[var(--bg-surface)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                        />
                      </div>
                    </div>
                    <p className="ct-help !mt-0">
                      Extensões aceitas: pdf, doc, docx, ppt, pptx, xls, xlsx, txt, csv, md, zip, rar, 7z, png, jpg, jpeg,
                      webp, mp4, mp3. O arquivo vai para o bucket privado do Backblaze B2.
                    </p>
                    {uploadError ? <p className="text-[0.8rem] text-red-300" role="alert">{uploadError}</p> : null}
                    {!b2Configured ? (
                      <p className="text-[0.8rem] text-amber-300">Configure as variáveis B2_* para habilitar o envio.</p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="submit" className="btn-cta-primary btn-sm" disabled={uploadBusy || !b2Configured} aria-busy={uploadBusy}>
                        {uploadBusy ? <PendingSpinner /> : <i className="bi bi-cloud-arrow-up" aria-hidden="true" />}
                        {uploadBusy ? "Enviando…" : "Enviar para o B2"}
                      </button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => setUploadItemId(null)} disabled={uploadBusy}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : null}

                {item.files.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-dashed border-[var(--border-subtle)] px-3.5 py-3 text-xs text-[var(--text-muted)]">
                    Nenhum arquivo cadastrado neste item. O seed não cria arquivos fictícios — envie os materiais reais
                    para o B2.
                  </p>
                ) : (
                  <ul className="mt-4 flex flex-col gap-2">
                    {item.files.map((file) => {
                      const confirmingFile = confirmDeleteFileId === file.id;
                      const deletingFile = isPending && deletingKey === `file:${file.id}`;
                      return (
                        <li key={file.id} className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <i className={`bi ${fileIcon(file.mime_type, file.original_name)} text-lg text-[var(--brand-primary)]`} aria-hidden="true" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-white">{file.title}</p>
                                <p className="truncate font-code text-[0.65rem] text-[var(--text-subtle)]">
                                  {file.original_name} · {formatBytes(file.size_bytes)} · ordem {file.display_order}
                                </p>
                              </div>
                            </div>
                            {canDelete ? (
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => setConfirmDeleteFileId(file.id)}
                                disabled={deletingFile || confirmingFile}
                                aria-expanded={confirmingFile}
                              >
                                <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                              </button>
                            ) : null}
                          </div>
                          {confirmingFile ? (
                            <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão do arquivo">
                              <span className="text-xs">Excluir o arquivo “{file.title}” do catálogo e do Backblaze B2?</span>
                              <div className="flex flex-wrap gap-1.5">
                                <button type="button" className="btn-danger btn-sm" onClick={() => handleDeleteFile(file.id)} disabled={deletingFile} aria-busy={deletingFile}>
                                  {deletingFile ? "Excluindo…" : "Confirmar exclusão"}
                                </button>
                                <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteFileId(null)} disabled={deletingFile}>Cancelar</button>
                              </div>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

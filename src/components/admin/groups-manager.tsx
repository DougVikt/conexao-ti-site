"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteGroupAction, saveGroupAction } from "@/app/(app)/admin/chaves/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { slugify } from "@/lib/format";

export interface AdminGroupRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  userCount: number;
  keyCount: number;
}

export function GroupsManager({ groups }: { groups: AdminGroupRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState(groups);
  const [createName, setCreateName] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(groups);
  }, [groups]);

  function clearFeedback() {
    setMessage(null);
    setError(null);
  }

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    clearFeedback();
    setCreateError(null);
    setCreateFieldErrors({});
    setPendingKey("create");
    startTransition(async () => {
      const result = await saveGroupAction(null, formData);
      setPendingKey(null);
      if (result.ok) {
        setMessage(result.message ?? "Grupo criado.");
        setCreateName("");
        setCreateSlug("");
        setCreateDescription("");
        setSlugTouched(false);
        router.refresh();
      } else {
        setCreateError(result.message);
        setCreateFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  function openEdit(group: AdminGroupRow) {
    clearFeedback();
    setCreateError(null);
    setCreateFieldErrors({});
    setDeleteError(null);
    setEditError(null);
    setEditFieldErrors({});
    setConfirmDeleteId(null);
    setEditingId((current) => (current === group.id ? null : group.id));
  }

  function openDelete(id: string) {
    clearFeedback();
    setCreateError(null);
    setEditError(null);
    setDeleteError(null);
    setEditingId(null);
    setConfirmDeleteId((current) => (current === id ? null : id));
  }

  function handleEditSubmit(event: FormEvent<HTMLFormElement>, groupId: string) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("id", groupId);
    clearFeedback();
    setEditError(null);
    setEditFieldErrors({});
    setPendingKey(`edit:${groupId}`);
    startTransition(async () => {
      const result = await saveGroupAction(null, formData);
      setPendingKey(null);
      if (result.ok) {
        setMessage(result.message ?? "Grupo atualizado.");
        setEditingId(null);
        router.refresh();
      } else {
        setEditError(result.message);
        setEditFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  function handleDelete(groupId: string) {
    clearFeedback();
    setDeleteError(null);
    setPendingKey(`delete:${groupId}`);
    startTransition(async () => {
      const result = await deleteGroupAction(groupId);
      setPendingKey(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== groupId));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Grupo excluído.");
        router.refresh();
      } else {
        setDeleteError(result.message);
      }
    });
  }

  const creating = isPending && pendingKey === "create";

  return (
    <div className="flex flex-col gap-5">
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

      <section className="ct-card ct-card-pad" aria-labelledby="group-create-title">
        <h2 id="group-create-title" className="font-title text-base font-bold text-white">
          Novo grupo
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          Grupos organizam os usuários (alunos) e podem ser vinculados a chaves de acesso.
        </p>
        <form onSubmit={handleCreateSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          {createError ? (
            <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
              <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
              <span>{createError}</span>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="group-create-name" className="ct-label">
                Nome
              </label>
              <input
                id="group-create-name"
                name="name"
                type="text"
                value={createName}
                onChange={(event) => {
                  const value = event.target.value;
                  setCreateName(value);
                  if (!slugTouched) setCreateSlug(slugify(value));
                }}
                maxLength={80}
                className="ct-input"
                aria-invalid={createFieldErrors.name ? "true" : undefined}
                placeholder="Ex.: Turma 2026.1"
                disabled={creating}
              />
              {createFieldErrors.name ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {createFieldErrors.name}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="group-create-slug" className="ct-label">
                Slug
              </label>
              <input
                id="group-create-slug"
                name="slug"
                type="text"
                value={createSlug}
                onChange={(event) => {
                  setCreateSlug(event.target.value);
                  setSlugTouched(true);
                }}
                maxLength={80}
                className="ct-input font-code text-sm"
                aria-invalid={createFieldErrors.slug ? "true" : undefined}
                placeholder="gerado a partir do nome"
                disabled={creating}
              />
              {createFieldErrors.slug ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {createFieldErrors.slug}
                </p>
              ) : (
                <p className="ct-help">Minúsculas, números e hífens. Deixe vazio para gerar pelo nome.</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="group-create-description" className="ct-label">
                Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
              </label>
              <textarea
                id="group-create-description"
                name="description"
                rows={2}
                value={createDescription}
                onChange={(event) => setCreateDescription(event.target.value)}
                maxLength={300}
                className="ct-textarea"
                aria-invalid={createFieldErrors.description ? "true" : undefined}
                disabled={creating}
              />
              {createFieldErrors.description ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {createFieldErrors.description}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-cta-primary btn-sm" disabled={creating} aria-busy={creating}>
              {creating ? <PendingSpinner /> : <i className="bi bi-plus-lg" aria-hidden="true" />}
              {creating ? "Salvando…" : "Criar grupo"}
            </button>
          </div>
        </form>
      </section>

      <p className="text-sm text-[var(--text-muted)]">
        {items.length === 1 ? "1 grupo cadastrado" : `${items.length} grupos cadastrados`}
      </p>

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-collection"
          title="Nenhum grupo cadastrado"
          description="Crie o primeiro grupo no formulário acima para vincular usuários e chaves."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Slug</th>
                <th>Descrição</th>
                <th>Usuários</th>
                <th>Chaves vinculadas</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((group) => {
                const editOpen = editingId === group.id;
                const deleteOpen = confirmDeleteId === group.id;
                const editing = isPending && pendingKey === `edit:${group.id}`;
                const deleting = isPending && pendingKey === `delete:${group.id}`;
                const inUse = group.userCount > 0 || group.keyCount > 0;
                return (
                  <Fragment key={group.id}>
                    <tr>
                      <td className="min-w-[150px] font-semibold text-white">{group.name}</td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--brand-primary)]">
                        {group.slug}
                      </td>
                      <td className="max-w-[300px] text-sm text-[var(--text-muted)]">
                        {group.description ?? <span className="text-[var(--text-subtle)]">—</span>}
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-main)]">
                        {group.userCount}
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-main)]">
                        {group.keyCount}
                      </td>
                      <td className="min-w-[190px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            className="btn-cta-secondary btn-sm"
                            onClick={() => openEdit(group)}
                            disabled={isPending}
                            aria-expanded={editOpen}
                            aria-controls={`group-edit-${group.id}`}
                          >
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => openDelete(group.id)}
                            disabled={isPending}
                            aria-expanded={deleteOpen}
                            aria-controls={`group-delete-${group.id}`}
                          >
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        </div>
                      </td>
                    </tr>

                    {editOpen ? (
                      <tr id={`group-edit-${group.id}`}>
                        <td colSpan={6} className="bg-white/[0.02]">
                          <form
                            key={group.id}
                            onSubmit={(event) => handleEditSubmit(event, group.id)}
                            className="flex flex-col gap-3"
                            noValidate
                          >
                            <p className="text-sm font-semibold text-white">Editar grupo</p>
                            {editError ? (
                              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                                <span>{editError}</span>
                              </div>
                            ) : null}
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label htmlFor={`group-edit-name-${group.id}`} className="ct-label">
                                  Nome
                                </label>
                                <input
                                  id={`group-edit-name-${group.id}`}
                                  name="name"
                                  type="text"
                                  defaultValue={group.name}
                                  maxLength={80}
                                  className="ct-input"
                                  aria-invalid={editFieldErrors.name ? "true" : undefined}
                                  disabled={editing}
                                />
                                {editFieldErrors.name ? (
                                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                                    {editFieldErrors.name}
                                  </p>
                                ) : null}
                              </div>
                              <div>
                                <label htmlFor={`group-edit-slug-${group.id}`} className="ct-label">
                                  Slug
                                </label>
                                <input
                                  id={`group-edit-slug-${group.id}`}
                                  name="slug"
                                  type="text"
                                  defaultValue={group.slug}
                                  maxLength={80}
                                  className="ct-input font-code text-sm"
                                  aria-invalid={editFieldErrors.slug ? "true" : undefined}
                                  disabled={editing}
                                />
                                {editFieldErrors.slug ? (
                                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                                    {editFieldErrors.slug}
                                  </p>
                                ) : (
                                  <p className="ct-help">Se limpar o campo, o slug é gerado pelo nome.</p>
                                )}
                              </div>
                              <div className="sm:col-span-2">
                                <label htmlFor={`group-edit-description-${group.id}`} className="ct-label">
                                  Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
                                </label>
                                <textarea
                                  id={`group-edit-description-${group.id}`}
                                  name="description"
                                  rows={2}
                                  defaultValue={group.description ?? ""}
                                  maxLength={300}
                                  className="ct-textarea"
                                  aria-invalid={editFieldErrors.description ? "true" : undefined}
                                  disabled={editing}
                                />
                                {editFieldErrors.description ? (
                                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                                    {editFieldErrors.description}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="submit"
                                className="btn-cta-primary btn-sm"
                                disabled={editing}
                                aria-busy={editing}
                              >
                                {editing ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                                {editing ? "Salvando…" : "Salvar alterações"}
                              </button>
                              <button
                                type="button"
                                className="btn-ghost btn-sm"
                                onClick={() => setEditingId(null)}
                                disabled={editing}
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    ) : null}

                    {deleteOpen ? (
                      <tr id={`group-delete-${group.id}`}>
                        <td colSpan={6} className="bg-white/[0.02]">
                          {inUse ? (
                            <div className="ct-alert ct-alert-warn flex flex-col gap-2" role="alert">
                              <p className="flex items-start gap-2 text-sm text-white">
                                <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
                                <span>
                                  Grupo em uso por {group.userCount} usuários e {group.keyCount} chaves; não é possível
                                  excluir.
                                </span>
                              </p>
                              <div>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Fechar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="ct-alert ct-alert-warn flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                              <p className="text-sm text-white">
                                Excluir o grupo <strong>{group.name}</strong>? Esta ação não pode ser desfeita.
                              </p>
                              {deleteError ? (
                                <p className="text-xs text-red-300" role="alert">
                                  {deleteError}
                                </p>
                              ) : null}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  onClick={() => handleDelete(group.id)}
                                  disabled={deleting}
                                  aria-busy={deleting}
                                >
                                  {deleting ? <PendingSpinner /> : <i className="bi bi-trash3" aria-hidden="true" />}
                                  {deleting ? "Excluindo…" : "Confirmar exclusão"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                  disabled={deleting}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

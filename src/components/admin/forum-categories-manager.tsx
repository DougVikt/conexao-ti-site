"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  deleteForumCategoryAction,
  saveForumCategoryAction,
} from "@/app/(app)/admin/forum/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { FORUM_BASE } from "@/lib/forum";
import type { Tables } from "@/types/database";

type ForumCategoryRow = Tables<"forum_categories">;

interface ForumCategoriesManagerProps {
  categories: ForumCategoryRow[];
}

function sortByPosition(a: ForumCategoryRow, b: ForumCategoryRow): number {
  return a.position - b.position || a.name.localeCompare(b.name, "pt-BR");
}

/** CRUD de categorias e subfóruns do fórum (exclusivo do Super Admin). */
export function ForumCategoriesManager({ categories }: ForumCategoriesManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<"save" | "delete" | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const areas = categories.filter((category) => category.parent_id === null).sort(sortByPosition);
  const areaIds = new Set(areas.map((area) => area.id));
  const childrenByParent = new Map<string, ForumCategoryRow[]>();
  const orphans: ForumCategoryRow[] = [];
  for (const category of categories) {
    if (category.parent_id === null) continue;
    if (!areaIds.has(category.parent_id)) {
      orphans.push(category);
      continue;
    }
    const list = childrenByParent.get(category.parent_id) ?? [];
    list.push(category);
    childrenByParent.set(category.parent_id, list);
  }
  for (const list of childrenByParent.values()) list.sort(sortByPosition);

  const editingCategory = editingId ? categories.find((category) => category.id === editingId) ?? null : null;
  const editingHasChildren = Boolean(editingId && categories.some((category) => category.parent_id === editingId));
  const parentOptions = areas.filter((area) => area.id !== editingId);

  function clearFeedback() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
  }

  function startEdit(category: ForumCategoryRow) {
    clearFeedback();
    setConfirmDeleteId(null);
    setEditingId(category.id);
    window.setTimeout(() => {
      document.getElementById("forum-category-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function cancelEdit() {
    clearFeedback();
    setEditingId(null);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    if (editingId) formData.set("id", editingId);
    clearFeedback();
    setPendingAction("save");
    startTransition(async () => {
      const result = await saveForumCategoryAction(null, formData);
      setPendingAction(null);
      if (result.ok) {
        setMessage(result.message ?? "Categoria salva.");
        setEditingId(null);
        router.refresh();
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setError(Object.keys(result.fieldErrors ?? {}).length === 0 ? result.message : null);
      }
    });
  }

  function handleDelete(id: string) {
    clearFeedback();
    setDeletingId(id);
    setPendingAction("delete");
    startTransition(async () => {
      const result = await deleteForumCategoryAction(id);
      setDeletingId(null);
      setPendingAction(null);
      if (result.ok) {
        setConfirmDeleteId(null);
        if (editingId === id) setEditingId(null);
        setMessage(result.message ?? "Categoria excluída.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const saveBusy = isPending && pendingAction === "save";

  return (
    <div className="flex flex-col gap-6">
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

      <form
        id="forum-category-form"
        key={editingId ?? "new"}
        onSubmit={handleSave}
        className="ct-card ct-card-pad flex flex-col gap-4"
        noValidate
        aria-labelledby="forum-category-form-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="forum-category-form-title" className="font-title text-lg font-bold text-white">
              {editingCategory ? `Editar: ${editingCategory.name}` : "Nova categoria principal ou subfórum"}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              A hierarquia tem no máximo dois níveis: áreas principais (sem pai) e subfóruns (com pai). Só é possível
              excluir categorias sem subfóruns e sem tópicos.
            </p>
          </div>
          {editingCategory ? (
            <button type="button" className="forum-tool" onClick={cancelEdit} disabled={isPending}>
              <i className="bi bi-x-lg" aria-hidden="true" /> Cancelar edição
            </button>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="forum-category-name" className="ct-label">
              Nome
            </label>
            <input
              id="forum-category-name"
              name="name"
              type="text"
              required
              maxLength={60}
              defaultValue={editingCategory?.name ?? ""}
              className="ct-input"
              placeholder="Ex.: Banco de dados"
              aria-invalid={fieldErrors.name ? "true" : undefined}
            />
            {fieldErrors.name ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="forum-category-slug" className="ct-label">
              Slug (endereço)
            </label>
            <input
              id="forum-category-slug"
              name="slug"
              type="text"
              maxLength={60}
              defaultValue={editingCategory?.slug ?? ""}
              className="ct-input font-code"
              placeholder="Deixe vazio para gerar pelo nome"
              aria-invalid={fieldErrors.slug ? "true" : undefined}
              autoComplete="off"
            />
            {fieldErrors.slug ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.slug}
              </p>
            ) : (
              <p className="ct-help">
                Usado na URL {FORUM_BASE}/categoria/&lt;slug&gt;. Letras minúsculas, números e hífens.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="forum-category-parent" className="ct-label">
              Categoria principal
            </label>
            {editingHasChildren ? (
              <>
                <input type="hidden" name="parent_id" value="" />
                <select id="forum-category-parent" className="ct-select" disabled defaultValue="">
                  <option value="">Nenhuma (área principal)</option>
                </select>
                <p className="ct-help">
                  Esta área possui subfóruns e não pode virar subfórum. Mova ou exclua os subfóruns primeiro.
                </p>
              </>
            ) : (
              <select
                id="forum-category-parent"
                name="parent_id"
                defaultValue={editingCategory?.parent_id ?? ""}
                className="ct-select"
                aria-invalid={fieldErrors.parent_id ? "true" : undefined}
              >
                <option value="">Nenhuma (área principal)</option>
                {parentOptions.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
            )}
            {fieldErrors.parent_id ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.parent_id}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="forum-category-position" className="ct-label">
              Posição
            </label>
            <input
              id="forum-category-position"
              name="position"
              type="number"
              min={0}
              max={999}
              defaultValue={editingCategory?.position ?? 0}
              className="ct-input"
              aria-invalid={fieldErrors.position ? "true" : undefined}
            />
            {fieldErrors.position ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.position}
              </p>
            ) : (
              <p className="ct-help">Menor número aparece primeiro dentro da área.</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="forum-category-description" className="ct-label">
              Descrição
            </label>
            <textarea
              id="forum-category-description"
              name="description"
              rows={2}
              maxLength={200}
              defaultValue={editingCategory?.description ?? ""}
              className="ct-textarea !min-h-[64px]"
              placeholder="Texto exibido no índice e no topo do fórum."
            />
            {fieldErrors.description ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.description}
              </p>
            ) : null}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="forum-category-rules" className="ct-label">
              Regras específicas (opcional)
            </label>
            <textarea
              id="forum-category-rules"
              name="rules"
              rows={2}
              maxLength={1000}
              defaultValue={editingCategory?.rules ?? ""}
              className="ct-textarea !min-h-[64px]"
              placeholder="Ex.: Somente a equipe abre tópicos aqui."
            />
            {fieldErrors.rules ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.rules}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              name="is_hidden"
              defaultChecked={editingCategory?.is_hidden ?? false}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            Oculta para membros (visível só para a equipe do fórum)
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              name="is_archived"
              defaultChecked={editingCategory?.is_archived ?? false}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            Arquivada (somente leitura)
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              name="staff_only"
              defaultChecked={editingCategory?.staff_only ?? false}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            Só equipe abre tópicos (aplica-se a subfóruns; exige permissão <span className="font-code">create</span>)
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={saveBusy}>
            {saveBusy ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
            {saveBusy ? "Salvando…" : editingCategory ? "Salvar alterações" : "Criar categoria"}
          </button>
          <span className="text-xs text-[var(--text-subtle)]">
            As alterações valem imediatamente para todos os membros e ficam registradas na auditoria.
          </span>
        </div>
      </form>

      {categories.length === 0 ? (
        <AdminEmptyState
          icon="bi-diagram-3"
          title="Nenhuma categoria cadastrada"
          description="Crie a primeira área principal e depois os subfóruns, ou aplique a seed do fórum no Supabase para carregar as 30 categorias originais."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {areas.map((area) => {
            const children = childrenByParent.get(area.id) ?? [];
            return (
              <section key={area.id} className="ct-card overflow-hidden" aria-labelledby={`area-${area.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
                  <div className="min-w-0">
                    <h3 id={`area-${area.id}`} className="font-title text-base font-bold text-white">
                      <i className="bi bi-folder2-open mr-1.5 text-[var(--brand-primary)]" aria-hidden="true" />
                      {area.name}
                      <span className="ml-2 font-code text-[0.68rem] font-normal text-[var(--text-subtle)]">
                        /{area.slug} · pos. {area.position}
                      </span>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {area.is_hidden ? (
                        <span className="forum-badge forum-badge--hidden">
                          <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculta
                        </span>
                      ) : null}
                      {area.is_archived ? (
                        <span className="forum-badge forum-badge--locked">
                          <i className="bi bi-archive-fill" aria-hidden="true" /> Arquivada
                        </span>
                      ) : null}
                      <span className="forum-table__muted">
                        {children.length} {children.length === 1 ? "subfórum" : "subfóruns"}
                      </span>
                    </div>
                    {area.description ? (
                      <p className="forum-table__muted mt-1 max-w-2xl">{area.description}</p>
                    ) : null}
                  </div>
                  <CategoryActions
                    category={area}
                    baseHref={`${FORUM_BASE}/categoria/${area.slug}`}
                    confirming={confirmDeleteId === area.id}
                    busy={isPending && pendingAction === "delete" && deletingId === area.id}
                    disabled={isPending}
                    onEdit={() => startEdit(area)}
                    onAskDelete={() => {
                      clearFeedback();
                      setConfirmDeleteId(area.id);
                    }}
                    onCancelDelete={() => setConfirmDeleteId(null)}
                    onConfirmDelete={() => handleDelete(area.id)}
                  />
                </div>
                {children.length === 0 ? (
                  <p className="forum-table__empty">Nenhum subfórum nesta área.</p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {children.map((child) => (
                      <li
                        key={child.id}
                        className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-[0.93rem] font-bold text-white">
                            {child.name}
                            <span className="ml-2 font-code text-[0.68rem] font-normal text-[var(--text-subtle)]">
                              /{child.slug} · pos. {child.position}
                            </span>
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {child.staff_only ? (
                              <span className="forum-badge forum-badge--announcement">
                                <i className="bi bi-shield-lock-fill" aria-hidden="true" /> Só equipe abre tópicos
                              </span>
                            ) : null}
                            {child.is_hidden ? (
                              <span className="forum-badge forum-badge--hidden">
                                <i className="bi bi-eye-slash-fill" aria-hidden="true" /> Oculto
                              </span>
                            ) : null}
                            {child.is_archived ? (
                              <span className="forum-badge forum-badge--locked">
                                <i className="bi bi-archive-fill" aria-hidden="true" /> Arquivado
                              </span>
                            ) : null}
                          </div>
                          {child.description ? (
                            <p className="forum-table__muted mt-1 max-w-2xl">{child.description}</p>
                          ) : null}
                          {child.rules ? (
                            <p className="forum-table__muted mt-1 max-w-2xl whitespace-pre-line">
                              Regras: {child.rules}
                            </p>
                          ) : null}
                        </div>
                        <CategoryActions
                          category={child}
                          baseHref={`${FORUM_BASE}/categoria/${child.slug}`}
                          confirming={confirmDeleteId === child.id}
                          busy={isPending && pendingAction === "delete" && deletingId === child.id}
                          disabled={isPending}
                          onEdit={() => startEdit(child)}
                          onAskDelete={() => {
                            clearFeedback();
                            setConfirmDeleteId(child.id);
                          }}
                          onCancelDelete={() => setConfirmDeleteId(null)}
                          onConfirmDelete={() => handleDelete(child.id)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          {orphans.length > 0 ? (
            <section className="ct-card overflow-hidden" aria-labelledby="forum-orphans-title">
              <div className="border-b border-[var(--border-subtle)] px-4 py-3">
                <h3 id="forum-orphans-title" className="font-title text-base font-bold text-white">
                  Subfóruns sem área principal
                </h3>
                <p className="forum-table__muted mt-0.5">
                  Categorias cujo pai não existe mais. Edite para vinculá-las a uma área principal.
                </p>
              </div>
              <ul className="divide-y divide-[var(--border-subtle)]">
                {orphans.map((child) => (
                  <li
                    key={child.id}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-[0.93rem] font-bold text-white">
                        {child.name}
                        <span className="ml-2 font-code text-[0.68rem] font-normal text-[var(--text-subtle)]">
                          /{child.slug}
                        </span>
                      </p>
                    </div>
                    <CategoryActions
                      category={child}
                      baseHref={`${FORUM_BASE}/categoria/${child.slug}`}
                      confirming={confirmDeleteId === child.id}
                      busy={isPending && pendingAction === "delete" && deletingId === child.id}
                      disabled={isPending}
                      onEdit={() => startEdit(child)}
                      onAskDelete={() => {
                        clearFeedback();
                        setConfirmDeleteId(child.id);
                      }}
                      onCancelDelete={() => setConfirmDeleteId(null)}
                      onConfirmDelete={() => handleDelete(child.id)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

function CategoryActions({
  category,
  baseHref,
  confirming,
  busy,
  disabled,
  onEdit,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  category: ForumCategoryRow;
  baseHref: string;
  confirming: boolean;
  busy: boolean;
  disabled: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      <a href={baseHref} className="forum-tool" title="Abrir fórum no site">
        <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Abrir
      </a>
      {confirming ? (
        <>
          <button
            type="button"
            className="forum-tool forum-tool--danger"
            onClick={onConfirmDelete}
            disabled={disabled}
            aria-busy={busy}
            aria-label={`Confirmar exclusão de ${category.name}`}
          >
            {busy ? <PendingSpinner /> : <i className="bi bi-trash3" aria-hidden="true" />} Confirmar exclusão
          </button>
          <button type="button" className="forum-tool" onClick={onCancelDelete} disabled={disabled}>
            Cancelar
          </button>
        </>
      ) : (
        <>
          <button type="button" className="forum-tool" onClick={onEdit} disabled={disabled}>
            <i className="bi bi-pencil-square" aria-hidden="true" /> Editar
          </button>
          <button
            type="button"
            className="forum-tool forum-tool--danger"
            onClick={onAskDelete}
            disabled={disabled}
            aria-label={`Excluir ${category.name}`}
          >
            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
          </button>
        </>
      )}
    </div>
  );
}

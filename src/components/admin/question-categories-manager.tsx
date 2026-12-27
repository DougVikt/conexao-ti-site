"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  deleteQuestionCategoryAction,
  saveQuestionCategoryAction,
} from "@/app/(app)/admin/perguntas/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import type { AdminQuestionCategoryRow } from "@/components/admin/questions-manager";

interface QuestionCategoriesManagerProps {
  categories: AdminQuestionCategoryRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; category: AdminQuestionCategoryRow };

export function QuestionCategoriesManager({
  categories,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
}: QuestionCategoriesManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(categories);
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
    setItems(categories);
  }, [categories]);

  const editing = panel.mode === "edit" ? panel.category : null;
  const nextOrder =
    items.length === 0 ? 0 : Math.max(...items.map((item) => item.display_order)) + 1;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(category: AdminQuestionCategoryRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", category });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveQuestionCategoryAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Categoria salva.");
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
      const result = await deleteQuestionCategoryAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Categoria excluída.");
        if (panel.mode === "edit" && panel.category.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const activeCount = items.filter((item) => item.is_active).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {items.length === 1 ? "1 categoria" : `${items.length} categorias`} · {activeCount}{" "}
          {activeCount === 1 ? "ativa" : "ativas"} · categorias com perguntas vinculadas não podem ser excluídas
          (desative-as)
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Nova categoria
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
        <section className="ct-card ct-card-pad" aria-labelledby="category-form-title">
          <h2 id="category-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar categoria" : "Nova categoria"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            As categorias organizam as perguntas em <span className="font-code">/duvidas</span> e no formulário de envio
            dos usuários. Categorias inativas não aparecem no formulário.
          </p>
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
                <label htmlFor="category-label" className="ct-label">Nome</label>
                <input
                  id="category-label"
                  name="label"
                  type="text"
                  required
                  maxLength={60}
                  defaultValue={editing?.label ?? ""}
                  className="ct-input"
                  aria-invalid={fieldErrors.label ? "true" : undefined}
                />
                {fieldErrors.label ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.label}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="category-slug" className="ct-label">
                  Slug <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
                </label>
                <input
                  id="category-slug"
                  name="slug"
                  type="text"
                  maxLength={80}
                  defaultValue={editing?.slug ?? ""}
                  className="ct-input font-code text-sm"
                  placeholder="gerado a partir do nome"
                  aria-invalid={fieldErrors.slug ? "true" : undefined}
                />
                {fieldErrors.slug ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.slug}</p>
                ) : (
                  <p className="ct-help">Minúsculas, números e hífens (ex.: biblioteca).</p>
                )}
              </div>
              <div>
                <label htmlFor="category-order" className="ct-label">Ordem</label>
                <input
                  id="category-order"
                  name="display_order"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={editing?.display_order ?? nextOrder}
                  className="ct-input"
                  aria-invalid={fieldErrors.display_order ? "true" : undefined}
                />
                {fieldErrors.display_order ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.display_order}</p>
                ) : null}
              </div>
              <div className="flex items-end">
                <label className="ct-check">
                  <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} />
                  <span>Ativa (exibida no formulário e no FAQ)</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar categoria"}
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
          icon="bi-tags"
          title="Nenhuma categoria cadastrada"
          description="Crie uma categoria para que os usuários possam enviar perguntas e para publicar respostas no FAQ."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Ordem</th>
                <th>Categoria</th>
                <th>Slug</th>
                <th>Perguntas</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((category) => {
                const confirming = confirmDeleteId === category.id;
                const busy = isPending && deletingId === category.id;
                const blocked = category.question_count > 0;
                return (
                  <tr key={category.id}>
                    <td className="font-code text-xs text-[var(--text-subtle)]">{category.display_order}</td>
                    <td className="font-semibold text-white">{category.label}</td>
                    <td className="font-code text-xs text-[var(--text-muted)]">/{category.slug}</td>
                    <td className="text-sm text-[var(--text-muted)]">
                      {category.question_count === 1 ? "1 pergunta" : `${category.question_count} perguntas`}
                    </td>
                    <td>
                      <span className={category.is_active ? "pill pill-success" : "pill"}>
                        {category.is_active ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td>
                      {!blocked ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canUpdate ? (
                            <button
                              type="button"
                              className="btn-cta-secondary btn-sm"
                              onClick={() => openEdit(category)}
                              disabled={isPending}
                            >
                              <i className="bi bi-pencil" aria-hidden="true" /> Editar
                            </button>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => setConfirmDeleteId(category.id)}
                              disabled={busy || confirming}
                              aria-expanded={confirming}
                            >
                              <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canUpdate ? (
                            <button
                              type="button"
                              className="btn-cta-secondary btn-sm"
                              onClick={() => openEdit(category)}
                              disabled={isPending}
                            >
                              <i className="bi bi-pencil" aria-hidden="true" /> Editar
                            </button>
                          ) : null}
                          <span className="text-xs text-[var(--text-subtle)]">
                            Com perguntas vinculadas: desative em vez de excluir.
                          </span>
                        </div>
                      )}
                      {confirming && !blocked ? (
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">
                            Excluir a categoria “{category.label}”? Categorias sem perguntas vinculadas podem ser
                            removidas definitivamente.
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => handleDelete(category.id)}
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

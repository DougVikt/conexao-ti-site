"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteQuestionAction, saveQuestionAction } from "@/app/(app)/admin/perguntas/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateBR, formatDateTimeBR } from "@/lib/format";
import type { QuestionVisibility } from "@/types/database";

export interface AdminQuestionCategoryRow {
  id: string;
  slug: string;
  label: string;
  display_order: number;
  is_active: boolean;
  question_count: number;
}

export interface AdminQuestionRow {
  id: string;
  question: string;
  answer: string | null;
  category_id: string;
  category_label: string;
  author_id: string | null;
  author_name: string;
  author_label: string | null;
  visibility: QuestionVisibility;
  answered_by: string | null;
  answered_by_name: string | null;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface QuestionsManagerProps {
  questions: AdminQuestionRow[];
  categories: AdminQuestionCategoryRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  isSuperAdmin: boolean;
  initialCreateOpen: boolean;
  filter: string;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; question: AdminQuestionRow };

const VISIBILITY_LABELS: Record<QuestionVisibility, string> = {
  public: "Publicada",
  admins: "Interna (admins)",
  super_admin: "Oculta (Super Admin)",
};

function visibilityPill(visibility: QuestionVisibility): string {
  if (visibility === "public") return "pill pill-success";
  if (visibility === "admins") return "pill pill-warn";
  return "pill pill-danger";
}

export function QuestionsManager({
  questions,
  categories,
  canCreate,
  canUpdate,
  canDelete,
  isSuperAdmin,
  initialCreateOpen,
  filter,
}: QuestionsManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(questions);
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
    setItems(questions);
  }, [questions]);

  const editing = panel.mode === "edit" ? panel.question : null;

  const categoryOptions = categories.filter(
    (category) => category.is_active || category.id === editing?.category_id,
  );

  const visibilityOptions: QuestionVisibility[] = isSuperAdmin
    ? ["public", "admins", "super_admin"]
    : ["public", "admins"];

  const currentVisibility: QuestionVisibility = editing?.visibility ?? "admins";
  if (!visibilityOptions.includes(currentVisibility)) visibilityOptions.unshift(currentVisibility);

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(question: AdminQuestionRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", question });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveQuestionAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Pergunta salva.");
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
      const result = await deleteQuestionAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Pergunta excluída.");
        if (panel.mode === "edit" && panel.question.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const activeCategoryCount = categories.filter((category) => category.is_active).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {items.length === 1 ? "1 pergunta" : `${items.length} perguntas`} nesta lista ·{" "}
          {categories.length === 1 ? "1 categoria" : `${categories.length} categorias`} ({activeCategoryCount}{" "}
          {activeCategoryCount === 1 ? "ativa" : "ativas"})
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Nova pergunta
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
        <section className="ct-card ct-card-pad" aria-labelledby="question-form-title">
          <h2 id="question-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Responder / editar pergunta" : "Nova pergunta"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Para publicar em <span className="font-code">/duvidas</span> é obrigatório preencher a resposta. Perguntas
            criadas por admins ficam com a autoria do próprio admin; perguntas de usuários preservam o autor original.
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
                <label htmlFor="question-category" className="ct-label">Categoria</label>
                <select
                  id="question-category"
                  name="category_id"
                  defaultValue={editing?.category_id ?? ""}
                  className="ct-select"
                  aria-invalid={fieldErrors.category_id ? "true" : undefined}
                >
                  <option value="">Selecione…</option>
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.label}
                      {category.is_active ? "" : " (inativa)"}
                    </option>
                  ))}
                </select>
                {fieldErrors.category_id ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.category_id}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="question-visibility" className="ct-label">Visibilidade</label>
                <select
                  id="question-visibility"
                  name="visibility"
                  defaultValue={currentVisibility}
                  className="ct-select"
                  aria-invalid={fieldErrors.visibility ? "true" : undefined}
                >
                  {visibilityOptions.map((value) => (
                    <option key={value} value={value}>{VISIBILITY_LABELS[value]}</option>
                  ))}
                </select>
                {fieldErrors.visibility ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.visibility}</p>
                ) : (
                  <p className="ct-help">
                    {isSuperAdmin
                      ? "“Oculta (Super Admin)” fica visível apenas para Super Admin (duplicadas/inadequadas)."
                      : "“Publicada” aparece em /duvidas; “Interna” fica visível apenas para admins."}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="question-text" className="ct-label">Pergunta</label>
              {editing && !isSuperAdmin ? (
                <>
                  <input type="hidden" name="question" value={editing.question} />
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-3 text-sm whitespace-pre-line text-white">
                    {editing.question}
                  </div>
                  <p className="ct-help">
                    O administrador padrão não pode reescrever a pergunta original (trigger{" "}
                    <span className="font-code">protect_question_fields</span>). Apenas o Super Admin pode editar o
                    texto.
                  </p>
                </>
              ) : (
                <>
                  <textarea
                    id="question-text"
                    name="question"
                    rows={3}
                    required
                    minLength={10}
                    maxLength={1000}
                    defaultValue={editing?.question ?? ""}
                    className="ct-textarea"
                    aria-invalid={fieldErrors.question ? "true" : undefined}
                  />
                  {fieldErrors.question ? (
                    <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.question}</p>
                  ) : null}
                </>
              )}
            </div>

            {editing && isSuperAdmin && !editing.author_id ? (
              <div>
                <label htmlFor="question-author-label" className="ct-label">
                  Autor exibido <span className="font-normal text-[var(--text-subtle)]">(opcional, legado sem conta)</span>
                </label>
                <input
                  id="question-author-label"
                  name="author_label"
                  type="text"
                  maxLength={80}
                  defaultValue={editing.author_label ?? ""}
                  className="ct-input"
                  placeholder="Ex.: Ana Silva"
                  aria-invalid={fieldErrors.author_label ? "true" : undefined}
                />
                <p className="ct-help">
                  Perguntas sem conta (seed/legado) usam este rótulo. Perguntas de usuários mostram o nome atual do
                  perfil.
                </p>
                {fieldErrors.author_label ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.author_label}</p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor="question-answer" className="ct-label">
                Resposta{" "}
                <span className="font-normal text-[var(--text-subtle)]">(obrigatória para publicar)</span>
              </label>
              <textarea
                id="question-answer"
                name="answer"
                rows={5}
                maxLength={10000}
                defaultValue={editing?.answer ?? ""}
                className="ct-textarea"
                placeholder="Escreva a resposta que será exibida na pergunta…"
                aria-invalid={fieldErrors.answer ? "true" : undefined}
              />
              {fieldErrors.answer ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.answer}</p>
              ) : (
                <p className="ct-help">
                  Ao salvar uma resposta nova, o sistema registra você como respondedor e a data/hora da resposta.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar pergunta"}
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
          icon="bi-patch-question"
          title={
            filter === "sem-resposta"
              ? "Nenhuma pergunta aguardando resposta"
              : filter === "ocultas"
                ? "Nenhuma pergunta oculta"
                : "Nenhuma pergunta nesta lista"
          }
          description={
            filter === "sem-resposta"
              ? "Todas as perguntas visíveis já foram respondidas. Ajuste o filtro para ver as demais."
              : "Envie uma pergunta pela área do usuário (/inicio/duvidas) ou crie uma pergunta interna."
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => {
            const confirming = confirmDeleteId === item.id;
            const busy = isPending && deletingId === item.id;
            const answered = Boolean(item.answer && item.answer.trim().length > 0);
            return (
              <li key={item.id} className="ct-card ct-card-pad">
                <article aria-labelledby={`question-${item.id}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-alt">
                      <i className="bi bi-tag" aria-hidden="true" /> {item.category_label}
                    </span>
                    <span className={visibilityPill(item.visibility)}>{VISIBILITY_LABELS[item.visibility]}</span>
                    {answered ? (
                      <span className="pill pill-success">
                        <i className="bi bi-check2-circle" aria-hidden="true" /> Respondida
                      </span>
                    ) : (
                      <span className="pill pill-warn">
                        <i className="bi bi-hourglass-split" aria-hidden="true" /> Aguardando resposta
                      </span>
                    )}
                    <span className="ml-auto font-code text-[0.7rem] text-[var(--text-subtle)]">
                      {formatDateBR(item.created_at)}
                    </span>
                  </div>

                  <h3
                    id={`question-${item.id}`}
                    className="mt-2.5 font-title text-[1.02rem] font-bold leading-snug whitespace-pre-line break-words text-white"
                  >
                    {item.question}
                  </h3>

                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    <i className="bi bi-person" aria-hidden="true" /> {item.author_name}
                    {item.author_id ? " · usuário cadastrado" : " · registro legado"}
                    {item.answered_by_name && item.answered_at ? (
                      <>
                        {" "}· respondida por {item.answered_by_name} em {formatDateTimeBR(item.answered_at)}
                      </>
                    ) : item.answer ? (
                      " · resposta sem registro de respondedor (seed/legado)"
                    ) : null}
                  </p>

                  {answered ? (
                    <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-3">
                      <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                        Resposta
                      </p>
                      <p className="mt-1 text-sm whitespace-pre-line break-words text-[var(--text-main)]">
                        {item.answer}
                      </p>
                    </div>
                  ) : null}

                  {(canUpdate || canDelete) ? (
                    <div className="mt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button
                            type="button"
                            className="btn-cta-secondary btn-sm"
                            onClick={() => openEdit(item)}
                            disabled={isPending}
                          >
                            <i className="bi bi-pencil" aria-hidden="true" /> {answered ? "Editar / publicar" : "Responder"}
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
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">
                            Excluir definitivamente esta pergunta? A ação é restrita ao Super Admin e fica registrada na
                            auditoria (<span className="font-code">question.deleted</span>).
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
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

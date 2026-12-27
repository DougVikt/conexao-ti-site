"use client";

import { useActionState, useEffect, useState } from "react";
import { submitQuestionAction } from "@/app/(app)/inicio/duvidas/actions";
import type { QuestionCategoryData } from "@/lib/data/public";

/** Formulário inline de envio de pergunta (usuário ativo; sem edição/exclusão depois). */
export function QuestionForm({ categories }: { categories: QuestionCategoryData[] }) {
  const [state, formAction, isPending] = useActionState(submitQuestionAction, null);
  const [question, setQuestion] = useState("");

  useEffect(() => {
    if (state?.ok) setQuestion("");
  }, [state]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};

  if (categories.length === 0) return null;

  return (
    <section className="ct-card ct-card-pad" aria-labelledby="enviar-pergunta-title">
      <h2 id="enviar-pergunta-title" className="font-title text-lg font-bold text-white">
        Enviar uma pergunta
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Sua pergunta vai para a equipe administrativa. Quando respondida, ela pode ser publicada aqui no FAQ (sem
        exibir seus dados pessoais). Não é possível editar nem excluir depois de enviada.
      </p>

      <form action={formAction} className="mt-4 flex flex-col gap-4" noValidate>
        <div aria-live="polite" className="flex flex-col gap-2">
          {state?.ok ? (
            <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
              <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
              <span>{state.message}</span>
            </div>
          ) : null}
          {state && !state.ok && state.code !== "validation_error" ? (
            <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
              <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
              <span>{state.message}</span>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
          <div>
            <label htmlFor="question-category" className="ct-label">
              Categoria
            </label>
            <select
              id="question-category"
              name="category_id"
              required
              defaultValue=""
              className="ct-select"
              aria-invalid={fieldErrors.category_id ? "true" : undefined}
              aria-describedby={fieldErrors.category_id ? "question-category-error" : undefined}
            >
              <option value="" disabled>
                Selecione…
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
            {fieldErrors.category_id ? (
              <p id="question-category-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.category_id}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="question-text" className="ct-label">
              Sua pergunta
            </label>
            <textarea
              id="question-text"
              name="question"
              rows={3}
              required
              minLength={10}
              maxLength={1000}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              className="ct-textarea"
              placeholder="Descreva sua dúvida com o máximo de detalhes possível…"
              aria-invalid={fieldErrors.question ? "true" : undefined}
              aria-describedby={fieldErrors.question ? "question-text-error" : "question-text-help"}
            />
            {fieldErrors.question ? (
              <p id="question-text-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {fieldErrors.question}
              </p>
            ) : (
              <p id="question-text-help" className="ct-help">
                De 10 a 1000 caracteres.
              </p>
            )}
          </div>
        </div>

        <div>
          <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
            {isPending ? (
              <span
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden="true"
              />
            ) : (
              <i className="bi bi-send" aria-hidden="true" />
            )}
            {isPending ? "Enviando…" : "Enviar pergunta"}
          </button>
        </div>
      </form>
    </section>
  );
}

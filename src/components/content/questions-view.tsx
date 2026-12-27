"use client";

import { useMemo, useState } from "react";
import type { PublicQuestionData, QuestionCategoryData } from "@/lib/data/public";
import { formatDateBR } from "@/lib/format";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Lista pública de dúvidas: busca + categorias + resposta expandida inline. */
export function QuestionsView({
  questions,
  categories,
}: {
  questions: PublicQuestionData[];
  categories: QuestionCategoryData[];
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string>("todas");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { todas: questions.length };
    for (const question of questions) counts[question.category_id] = (counts[question.category_id] ?? 0) + 1;
    return counts;
  }, [questions]);

  const visibleCategories = useMemo(
    () => categories.filter((category) => (categoryCounts[category.id] ?? 0) > 0),
    [categories, categoryCounts],
  );

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return questions.filter((question) => {
      if (categoryId !== "todas" && question.category_id !== categoryId) return false;
      if (!q) return true;
      const haystack = normalize(
        [question.question, question.answer ?? "", question.category ?? "", question.author_name].join(" "),
      );
      return haystack.includes(q);
    });
  }, [questions, categoryId, query]);

  const hasFilters = query.trim().length > 0 || categoryId !== "todas";

  function clearFilters() {
    setQuery("");
    setCategoryId("todas");
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="ct-card ct-card-pad flex flex-col gap-4" aria-label="Busca e filtros de dúvidas">
        <div className="quick-search-wrapper">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            className="quick-search-input"
            placeholder="Buscar dúvida, resposta ou assunto…"
            aria-label="Buscar dúvidas"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por categoria">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={categoryId === "todas"}
            onClick={() => setCategoryId("todas")}
          >
            <i className="bi bi-grid" aria-hidden="true" />
            Todas ({categoryCounts.todas ?? 0})
          </button>
          {visibleCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="filter-chip"
              aria-pressed={categoryId === category.id}
              onClick={() => setCategoryId(category.id)}
            >
              {category.label} ({categoryCounts[category.id] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
          <p aria-live="polite">
            {filtered.length === 1 ? "1 dúvida encontrada" : `${filtered.length} dúvidas encontradas`}
          </p>
          {hasFilters ? (
            <button type="button" className="btn-ghost btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle" aria-hidden="true" />
              Limpar filtros
            </button>
          ) : null}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="ct-card ct-card-pad text-center">
          <i className="bi bi-patch-question text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            {questions.length === 0
              ? "Nenhuma dúvida publicada ainda."
              : "Nenhuma dúvida encontrada para os filtros selecionados."}
          </p>
          {hasFilters ? (
            <button type="button" className="btn-cta-secondary btn-sm mt-4" onClick={clearFilters}>
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((question) => {
            const expanded = expandedId === question.id;
            const answerId = `resposta-${question.id}`;
            return (
              <article key={question.id} className="ct-card ct-card-pad">
                <div className="flex flex-wrap items-center gap-2">
                  {question.category ? <span className="pill pill-info">{question.category}</span> : null}
                  <span className="font-code text-[0.68rem] text-[var(--text-subtle)]">
                    {formatDateBR(question.created_at)}
                  </span>
                  {question.author_name ? (
                    <span className="text-xs text-[var(--text-subtle)]">por {question.author_name}</span>
                  ) : null}
                </div>

                <h3 className="mt-2 font-title text-base font-bold leading-snug text-white">{question.question}</h3>

                {question.answer ? (
                  <>
                    <div className="mt-3">
                      <button
                        type="button"
                        className="btn-cta-secondary btn-sm"
                        aria-expanded={expanded}
                        aria-controls={answerId}
                        onClick={() => setExpandedId(expanded ? null : question.id)}
                      >
                        <i className={`bi ${expanded ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
                        {expanded ? "Recolher resposta" : "Ver resposta"}
                      </button>
                    </div>
                    <div id={answerId} hidden={!expanded} className="mt-3">
                      {expanded ? (
                        <div className="faq-answer whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                          {question.answer}
                        </div>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-[var(--text-subtle)]">Ainda sem resposta publicada.</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

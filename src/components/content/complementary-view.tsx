"use client";

import { useMemo, useState } from "react";
import type { ComplementaryCourseData } from "@/lib/data/public";
import {
  ACCESS_TYPE_LABELS,
  COMPLEMENTARY_CATEGORIES,
  COMPLEMENTARY_CATEGORY_KEYS,
  complementaryCategoryMeta,
  type ComplementaryCategoryKey,
} from "@/lib/course-areas";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const ACCESS_PILL: Record<string, string> = {
  gratuito: "pill pill-success",
  freemium: "pill pill-warn",
  pago: "pill pill-info",
};

/** Busca + 7 categorias + filtro de acesso + estatísticas reais. */
export function ComplementaryView({ courses }: { courses: ComplementaryCourseData[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"todos" | ComplementaryCategoryKey>("todos");
  const [access, setAccess] = useState<"todos" | "gratuito" | "freemium" | "pago">("todos");

  const stats = useMemo(() => {
    const free = courses.filter((course) => course.access_type === "gratuito").length;
    const platforms = new Set(courses.map((course) => course.platform.trim().toLowerCase())).size;
    return { total: courses.length, free, platforms };
  }, [courses]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { todos: courses.length };
    for (const course of courses) counts[course.category] = (counts[course.category] ?? 0) + 1;
    return counts;
  }, [courses]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return courses.filter((course) => {
      if (category !== "todos" && course.category !== category) return false;
      if (access !== "todos" && course.access_type !== access) return false;
      if (!q) return true;
      const haystack = normalize(
        [course.title, course.platform, course.description, course.tags.join(" "), course.level ?? ""].join(" "),
      );
      return haystack.includes(q);
    });
  }, [courses, category, access, query]);

  const hasFilters = query.trim().length > 0 || category !== "todos" || access !== "todos";

  function clearFilters() {
    setQuery("");
    setCategory("todos");
    setAccess("todos");
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="ct-card ct-card-pad flex flex-col gap-4" aria-label="Busca e filtros de cursos complementares">
        <div className="quick-search-wrapper">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            className="quick-search-input"
            placeholder="Buscar curso, plataforma ou assunto…"
            aria-label="Buscar cursos complementares"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por categoria">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={category === "todos"}
            onClick={() => setCategory("todos")}
          >
            <i className="bi bi-grid" aria-hidden="true" />
            Todas ({categoryCounts.todos ?? 0})
          </button>
          {COMPLEMENTARY_CATEGORY_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="filter-chip"
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
            >
              <i className={`bi ${COMPLEMENTARY_CATEGORIES[key].icon}`} aria-hidden="true" />
              {COMPLEMENTARY_CATEGORIES[key].label} ({categoryCounts[key] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por tipo de acesso">
          <span className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">Acesso:</span>
          {(
            [
              { key: "todos", label: "Todos" },
              { key: "gratuito", label: "Gratuitos" },
              { key: "freemium", label: "Freemium" },
              { key: "pago", label: "Pagos" },
            ] as const
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              className="filter-chip"
              aria-pressed={access === option.key}
              onClick={() => setAccess(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--text-muted)]">
          <p aria-live="polite">
            <strong className="text-[var(--text-main)]">{stats.total}</strong> cursos e recursos ·{" "}
            <strong className="text-emerald-300">{stats.free}</strong> gratuitos ·{" "}
            <strong className="text-[var(--brand-primary)]">{stats.platforms}</strong> plataformas
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-subtle)]">
              {filtered.length === 1 ? "1 resultado" : `${filtered.length} resultados`}
            </span>
            {hasFilters ? (
              <button type="button" className="btn-ghost btn-sm" onClick={clearFilters}>
                <i className="bi bi-x-circle" aria-hidden="true" />
                Limpar filtros
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="ct-card ct-card-pad text-center">
          <i className="bi bi-laptop text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Nenhum curso ou recurso encontrado para os filtros selecionados.
          </p>
          {hasFilters ? (
            <button type="button" className="btn-cta-secondary btn-sm mt-4" onClick={clearFilters}>
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const meta = complementaryCategoryMeta(course.category);
            return (
              <article key={course.id} className="ct-card ct-card-hover flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="pill pill-alt">
                    <i className={`bi ${meta.icon}`} aria-hidden="true" />
                    {meta.label}
                  </span>
                  <span className={ACCESS_PILL[course.access_type] ?? "pill"}>
                    {ACCESS_TYPE_LABELS[course.access_type] ?? course.access_type}
                  </span>
                </div>

                <div>
                  <h2 className="font-title text-base font-bold leading-snug text-white">{course.title}</h2>
                  <p className="mt-1 font-code text-[0.7rem] text-[var(--text-subtle)]">{course.platform}</p>
                </div>

                <p className="clamp-3 text-sm text-[var(--text-muted)]">{course.description}</p>

                {course.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {course.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border-subtle)] bg-white/[0.03] px-2 py-0.5 text-[0.68rem] text-[var(--text-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-subtle)]">
                  {course.level ? (
                    <span>
                      <i className="bi bi-bar-chart" aria-hidden="true" /> {course.level}
                    </span>
                  ) : null}
                  {course.duration_label ? (
                    <span>
                      <i className="bi bi-clock" aria-hidden="true" /> {course.duration_label}
                    </span>
                  ) : null}
                  {course.language ? (
                    <span>
                      <i className="bi bi-translate" aria-hidden="true" /> {course.language}
                    </span>
                  ) : null}
                </div>

                <a
                  href={course.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cta-secondary btn-sm mt-auto self-start"
                >
                  <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                  Acessar curso
                </a>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

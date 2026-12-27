"use client";

import { useMemo, useState } from "react";
import type { CourseData } from "@/lib/data/public";
import { COURSE_AREAS, COURSE_AREA_KEYS, courseAreaMeta, type CourseAreaKey } from "@/lib/course-areas";
import { formatSemestersDuration } from "@/lib/format";

const DEGREE_LABELS: Record<string, string> = {
  tecnologo: "Tecnólogo",
  bacharelado: "Bacharelado",
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Busca + filtro pelas 5 áreas + detalhes inline dos cursos de graduação. */
export function CursosView({ courses }: { courses: CourseData[] }) {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<"todos" | CourseAreaKey>("todos");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const areaCounts = useMemo(() => {
    const counts: Record<string, number> = { todos: courses.length };
    for (const course of courses) counts[course.area] = (counts[course.area] ?? 0) + 1;
    return counts;
  }, [courses]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return courses.filter((course) => {
      if (area !== "todos" && course.area !== area) return false;
      if (!q) return true;
      const haystack = normalize(
        [
          course.name,
          course.summary ?? "",
          course.objective ?? "",
          course.work_areas ?? "",
          course.strengths ?? "",
          course.example_project ?? "",
          ...course.curriculum.map((item) => item.name),
        ].join(" "),
      );
      return haystack.includes(q);
    });
  }, [courses, area, query]);

  function clearFilters() {
    setQuery("");
    setArea("todos");
  }

  const hasFilters = query.trim().length > 0 || area !== "todos";

  return (
    <div className="flex flex-col gap-5">
      <section className="ct-card ct-card-pad flex flex-col gap-4" aria-label="Busca e filtros de cursos">
        <div className="quick-search-wrapper">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            className="quick-search-input"
            placeholder="Buscar curso, disciplina ou área de atuação…"
            aria-label="Buscar cursos"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por área">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={area === "todos"}
            onClick={() => setArea("todos")}
          >
            <i className="bi bi-grid" aria-hidden="true" />
            Todas ({areaCounts.todos ?? 0})
          </button>
          {COURSE_AREA_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="filter-chip"
              aria-pressed={area === key}
              onClick={() => setArea(key)}
            >
              <i className={`bi ${COURSE_AREAS[key].icon}`} aria-hidden="true" />
              {COURSE_AREAS[key].label} ({areaCounts[key] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
          <p aria-live="polite">
            {filtered.length === 1 ? "1 curso encontrado" : `${filtered.length} cursos encontrados`}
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
          <i className="bi bi-mortarboard text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Nenhum curso encontrado para os filtros selecionados.
          </p>
          {hasFilters ? (
            <button type="button" className="btn-cta-secondary btn-sm mt-4" onClick={clearFilters}>
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((course) => {
            const meta = courseAreaMeta(course.area);
            const expanded = expandedId === course.id;
            const detailsId = `curso-detalhes-${course.id}`;
            return (
              <article key={course.id} className="ct-card ct-card-hover flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-xl text-[var(--brand-primary)]">
                    <i className={`bi ${course.icon ?? "bi-mortarboard"}`} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-title text-lg font-bold leading-snug text-white">{course.name}</h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="pill pill-info">{DEGREE_LABELS[course.degree_type] ?? course.degree_type}</span>
                      <span className="pill">{formatSemestersDuration(course.semesters)}</span>
                      <span className="pill pill-alt">{meta.label}</span>
                    </div>
                  </div>
                </div>

                {course.summary ? (
                  <p className={`mt-3 text-sm text-[var(--text-muted)] ${expanded ? "" : "clamp-3"}`}>
                    {course.summary}
                  </p>
                ) : null}

                <div className="mt-4 pt-1">
                  <button
                    type="button"
                    className="btn-cta-secondary btn-sm"
                    aria-expanded={expanded}
                    aria-controls={detailsId}
                    onClick={() => setExpandedId(expanded ? null : course.id)}
                  >
                    <i className={`bi ${expanded ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
                    {expanded ? "Recolher detalhes" : "Ver detalhes"}
                  </button>
                </div>

                <div id={detailsId} hidden={!expanded} className="mt-4 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4">
                  {expanded ? (
                    <>
                      {course.objective ? (
                        <div>
                          <h3 className="font-title text-sm font-bold text-white">Objetivo do curso</h3>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                            {course.objective}
                          </p>
                        </div>
                      ) : null}

                      {course.curriculum.length > 0 ? (
                        <div>
                          <h3 className="font-title text-sm font-bold text-white">Grade curricular</h3>
                          <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
                            {course.curriculum.map((item) => (
                              <li
                                key={`${item.position}-${item.name}`}
                                className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-white/[0.02] px-2.5 py-1.5 text-xs text-[var(--text-muted)]"
                              >
                                <span className="font-code text-[0.65rem] text-[var(--brand-primary)]">
                                  {String(item.position).padStart(2, "0")}
                                </span>
                                <span>{item.name}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      ) : null}

                      {course.example_project ? (
                        <div>
                          <h3 className="font-title text-sm font-bold text-white">Projeto de exemplo</h3>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                            {course.example_project}
                          </p>
                        </div>
                      ) : null}

                      {course.work_areas ? (
                        <div>
                          <h3 className="font-title text-sm font-bold text-white">Áreas de atuação</h3>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                            {course.work_areas}
                          </p>
                        </div>
                      ) : null}

                      {course.strengths ? (
                        <div>
                          <h3 className="font-title text-sm font-bold text-white">Pontos fortes</h3>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                            {course.strengths}
                          </p>
                        </div>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

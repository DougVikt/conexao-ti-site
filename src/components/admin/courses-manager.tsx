"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { deleteCourseAction, saveCourseAction } from "@/app/(app)/admin/cursos/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { COURSE_AREAS, COURSE_AREA_KEYS, courseAreaMeta } from "@/lib/course-areas";
import { formatSemestersDuration } from "@/lib/format";
import type { CourseArea, DegreeType } from "@/types/database";

export interface AdminCourseRow {
  id: string;
  slug: string;
  name: string;
  degree_type: DegreeType;
  semesters: number;
  area: CourseArea;
  icon: string | null;
  summary: string | null;
  objective: string | null;
  example_project: string | null;
  work_areas: string | null;
  strengths: string | null;
  display_order: number;
  curriculum: string[];
}

interface CoursesManagerProps {
  courses: AdminCourseRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; course: AdminCourseRow };

const ICON_SUGGESTIONS = [
  "bi-mortarboard",
  "bi-code-slash",
  "bi-cpu",
  "bi-bar-chart-line",
  "bi-hdd-network",
  "bi-shield-lock",
  "bi-kanban",
  "bi-robot",
  "bi-database",
  "bi-globe2",
];

const DEGREE_LABELS: Record<DegreeType, string> = {
  tecnologo: "Tecnólogo",
  bacharelado: "Bacharelado",
};

export function CoursesManager({ courses, canCreate, canUpdate, canDelete, initialCreateOpen }: CoursesManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(courses);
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
    setItems(courses);
  }, [courses]);

  const editing = panel.mode === "edit" ? panel.course : null;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(course: AdminCourseRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", course });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveCourseAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Curso salvo.");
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
      const result = await deleteCourseAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Curso excluído.");
        if (panel.mode === "edit" && panel.course.id === id) setPanel({ mode: "closed" });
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
          {items.length === 1 ? "1 curso cadastrado" : `${items.length} cursos cadastrados`} · a duração é derivada dos
          semestres
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo curso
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
        <section className="ct-card ct-card-pad" aria-labelledby="course-form-title">
          <h2 id="course-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar curso" : "Novo curso"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            O slug é gerado a partir do nome no cadastro e permanece estável; a grade curricular fica em tabela filha
            ordenada (uma linha por item).
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor="course-name" className="ct-label">Nome do curso</label>
                <input id="course-name" name="name" type="text" required maxLength={140} defaultValue={editing?.name ?? ""} className="ct-input" aria-invalid={fieldErrors.name ? "true" : undefined} />
                {fieldErrors.name ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.name}</p> : null}
              </div>
              <div>
                <label htmlFor="course-degree" className="ct-label">Tipo de graduação</label>
                <select id="course-degree" name="degree_type" defaultValue={editing?.degree_type ?? "tecnologo"} className="ct-select">
                  {(Object.keys(DEGREE_LABELS) as DegreeType[]).map((key) => (
                    <option key={key} value={key}>{DEGREE_LABELS[key]}</option>
                  ))}
                </select>
                {fieldErrors.degree_type ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.degree_type}</p> : null}
              </div>
              <div>
                <label htmlFor="course-semesters" className="ct-label">Semestres</label>
                <input id="course-semesters" name="semesters" type="number" min={1} max={16} required defaultValue={editing?.semesters ?? 4} className="ct-input" aria-invalid={fieldErrors.semesters ? "true" : undefined} />
                {fieldErrors.semesters ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.semesters}</p> : null}
              </div>
              <div>
                <label htmlFor="course-area" className="ct-label">Área</label>
                <select id="course-area" name="area" defaultValue={editing?.area ?? "dev"} className="ct-select">
                  {COURSE_AREA_KEYS.map((key) => (
                    <option key={key} value={key}>{COURSE_AREAS[key].label}</option>
                  ))}
                </select>
                {fieldErrors.area ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.area}</p> : null}
              </div>
              <div>
                <label htmlFor="course-icon" className="ct-label">Ícone (Bootstrap Icons)</label>
                <input id="course-icon" name="icon" type="text" list="course-icon-list" maxLength={60} defaultValue={editing?.icon ?? ""} className="ct-input" placeholder="bi-mortarboard" aria-invalid={fieldErrors.icon ? "true" : undefined} />
                <datalist id="course-icon-list">
                  {ICON_SUGGESTIONS.map((icon) => <option key={icon} value={icon} />)}
                </datalist>
                {fieldErrors.icon ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.icon}</p> : null}
              </div>
              <div>
                <label htmlFor="course-order" className="ct-label">Ordem</label>
                <input id="course-order" name="display_order" type="number" min={0} max={999} defaultValue={editing?.display_order ?? 0} className="ct-input" aria-invalid={fieldErrors.display_order ? "true" : undefined} />
                {fieldErrors.display_order ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.display_order}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="course-slug" className="ct-label">Slug <span className="font-normal text-[var(--text-subtle)]">(opcional; gerado se vazio)</span></label>
                <input id="course-slug" name="slug" type="text" maxLength={120} defaultValue={editing?.slug ?? ""} className="ct-input font-code text-sm" placeholder="gerado-automaticamente" aria-invalid={fieldErrors.slug ? "true" : undefined} />
                {fieldErrors.slug ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.slug}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="course-summary" className="ct-label">Resumo <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="course-summary" name="summary" rows={2} maxLength={500} defaultValue={editing?.summary ?? ""} className="ct-textarea" aria-invalid={fieldErrors.summary ? "true" : undefined} />
                {fieldErrors.summary ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.summary}</p> : null}
              </div>
              <div>
                <label htmlFor="course-objective" className="ct-label">Objetivo <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="course-objective" name="objective" rows={3} maxLength={2000} defaultValue={editing?.objective ?? ""} className="ct-textarea" aria-invalid={fieldErrors.objective ? "true" : undefined} />
                {fieldErrors.objective ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.objective}</p> : null}
              </div>
              <div>
                <label htmlFor="course-example" className="ct-label">Projeto de exemplo <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="course-example" name="example_project" rows={3} maxLength={1000} defaultValue={editing?.example_project ?? ""} className="ct-textarea" aria-invalid={fieldErrors.example_project ? "true" : undefined} />
                {fieldErrors.example_project ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.example_project}</p> : null}
              </div>
              <div>
                <label htmlFor="course-work" className="ct-label">Áreas de atuação <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="course-work" name="work_areas" rows={3} maxLength={1000} defaultValue={editing?.work_areas ?? ""} className="ct-textarea" aria-invalid={fieldErrors.work_areas ? "true" : undefined} />
                {fieldErrors.work_areas ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.work_areas}</p> : null}
              </div>
              <div>
                <label htmlFor="course-strengths" className="ct-label">Pontos fortes <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="course-strengths" name="strengths" rows={3} maxLength={1000} defaultValue={editing?.strengths ?? ""} className="ct-textarea" aria-invalid={fieldErrors.strengths ? "true" : undefined} />
                {fieldErrors.strengths ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.strengths}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="course-curriculum" className="ct-label">Grade curricular <span className="font-normal text-[var(--text-subtle)]">(um item por linha)</span></label>
              <textarea
                id="course-curriculum"
                name="curriculum"
                rows={8}
                maxLength={5000}
                defaultValue={editing?.curriculum.join("\n") ?? ""}
                className="ct-textarea font-code text-[0.82rem]"
                placeholder={"Introdução à Programação\nLógica Matemática\n..."}
                aria-invalid={fieldErrors.curriculum ? "true" : undefined}
              />
              <p className="ct-help">Linhas vazias e duplicadas são ignoradas; a ordem das linhas vira a posição na grade.</p>
              {fieldErrors.curriculum ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.curriculum}</p> : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar curso"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <AdminEmptyState icon="bi-mortarboard" title="Nenhum curso cadastrado" description="Cadastre o primeiro curso do guia de graduação." />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Ordem</th>
                <th>Curso</th>
                <th>Graduação</th>
                <th>Grade</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((course) => {
                const area = courseAreaMeta(course.area);
                const confirming = confirmDeleteId === course.id;
                const busy = isPending && deletingId === course.id;
                return (
                  <tr key={course.id}>
                    <td className="font-code text-xs text-[var(--text-subtle)]">{course.display_order}</td>
                    <td className="min-w-[240px]">
                      <div className="flex items-start gap-2.5">
                        <i className={`bi ${course.icon ?? area.icon} mt-0.5 text-[var(--brand-primary)]`} aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-white">{course.name}</p>
                          <p className="font-code text-[0.65rem] text-[var(--text-subtle)]">/{course.slug}</p>
                          <span className="pill mt-1">{area.label}</span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-sm text-[var(--text-main)]">
                      <p>{DEGREE_LABELS[course.degree_type] ?? course.degree_type}</p>
                      <p className="text-xs text-[var(--text-muted)]">{formatSemestersDuration(course.semesters)}</p>
                    </td>
                    <td className="whitespace-nowrap text-sm text-[var(--text-muted)]">
                      {course.curriculum.length === 1 ? "1 item" : `${course.curriculum.length} itens`}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(course)} disabled={isPending}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmDeleteId(course.id)} disabled={busy || confirming} aria-expanded={confirming}>
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                      {confirming ? (
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">Excluir “{course.name}”? A grade curricular vinculada também é removida.</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(course.id)} disabled={busy} aria-busy={busy}>
                              {busy ? "Excluindo…" : "Confirmar exclusão"}
                            </button>
                            <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)} disabled={busy}>Cancelar</button>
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

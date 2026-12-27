"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  deleteComplementaryCourseAction,
  saveComplementaryCourseAction,
} from "@/app/(app)/admin/cursos-complementares/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import {
  ACCESS_TYPE_LABELS,
  COMPLEMENTARY_CATEGORIES,
  COMPLEMENTARY_CATEGORY_KEYS,
  complementaryCategoryMeta,
} from "@/lib/course-areas";
import type { AccessType, ComplementaryCategory } from "@/types/database";

export interface AdminComplementaryRow {
  id: string;
  title: string;
  platform: string;
  category: ComplementaryCategory;
  description: string;
  level: string | null;
  duration_label: string | null;
  access_type: AccessType;
  language: string | null;
  url: string;
  is_active: boolean;
  tags: string[];
}

interface ComplementaryManagerProps {
  courses: AdminComplementaryRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
  filter: string;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; course: AdminComplementaryRow };

const ACCESS_KEYS: AccessType[] = ["gratuito", "freemium", "pago"];

export function ComplementaryManager({
  courses,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
}: ComplementaryManagerProps) {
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

  function openEdit(course: AdminComplementaryRow) {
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
      const result = await saveComplementaryCourseAction(null, formData);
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
      const result = await deleteComplementaryCourseAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Curso complementar excluído.");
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
          {items.length === 1 ? "1 curso" : `${items.length} cursos`} nesta lista · links externos precisam ser https:// e
          únicos
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo curso complementar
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
        <section className="ct-card ct-card-pad" aria-labelledby="complementary-form-title">
          <h2 id="complementary-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar curso complementar" : "Novo curso complementar"}
          </h2>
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
                <label htmlFor="comp-title" className="ct-label">Título</label>
                <input id="comp-title" name="title" type="text" required maxLength={160} defaultValue={editing?.title ?? ""} className="ct-input" aria-invalid={fieldErrors.title ? "true" : undefined} />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-platform" className="ct-label">Plataforma</label>
                <input id="comp-platform" name="platform" type="text" required maxLength={80} defaultValue={editing?.platform ?? ""} className="ct-input" aria-invalid={fieldErrors.platform ? "true" : undefined} />
                {fieldErrors.platform ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.platform}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-category" className="ct-label">Categoria</label>
                <select id="comp-category" name="category" defaultValue={editing?.category ?? "programacao"} className="ct-select">
                  {COMPLEMENTARY_CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>{COMPLEMENTARY_CATEGORIES[key].label}</option>
                  ))}
                </select>
                {fieldErrors.category ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.category}</p> : null}
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="comp-url" className="ct-label">Link do curso (https://)</label>
                <input id="comp-url" name="url" type="url" required maxLength={500} defaultValue={editing?.url ?? ""} className="ct-input font-code text-sm" placeholder="https://..." aria-invalid={fieldErrors.url ? "true" : undefined} />
                {fieldErrors.url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.url}</p> : null}
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="comp-description" className="ct-label">Descrição</label>
                <textarea id="comp-description" name="description" rows={2} required maxLength={800} defaultValue={editing?.description ?? ""} className="ct-textarea" aria-invalid={fieldErrors.description ? "true" : undefined} />
                {fieldErrors.description ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.description}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-access" className="ct-label">Acesso</label>
                <select id="comp-access" name="access_type" defaultValue={editing?.access_type ?? "gratuito"} className="ct-select">
                  {ACCESS_KEYS.map((key) => (
                    <option key={key} value={key}>{ACCESS_TYPE_LABELS[key]}</option>
                  ))}
                </select>
                {fieldErrors.access_type ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.access_type}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-level" className="ct-label">Nível <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="comp-level" name="level" type="text" maxLength={60} defaultValue={editing?.level ?? ""} className="ct-input" placeholder="Iniciante, Intermediário…" aria-invalid={fieldErrors.level ? "true" : undefined} />
                {fieldErrors.level ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.level}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-duration" className="ct-label">Duração <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="comp-duration" name="duration_label" type="text" maxLength={80} defaultValue={editing?.duration_label ?? ""} className="ct-input" placeholder="20h, 4 semanas…" aria-invalid={fieldErrors.duration_label ? "true" : undefined} />
                {fieldErrors.duration_label ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.duration_label}</p> : null}
              </div>
              <div>
                <label htmlFor="comp-language" className="ct-label">Idioma <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="comp-language" name="language" type="text" maxLength={40} defaultValue={editing?.language ?? ""} className="ct-input" placeholder="Português, Inglês…" aria-invalid={fieldErrors.language ? "true" : undefined} />
                {fieldErrors.language ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.language}</p> : null}
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="comp-tags" className="ct-label">Tags <span className="font-normal text-[var(--text-subtle)]">(separadas por vírgula)</span></label>
                <input id="comp-tags" name="tags" type="text" maxLength={300} defaultValue={editing?.tags.join(", ") ?? ""} className="ct-input" placeholder="Python, Backend, Iniciante" aria-invalid={fieldErrors.tags ? "true" : undefined} />
                {fieldErrors.tags ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.tags}</p> : null}
              </div>
            </div>

            <label className="ct-check">
              <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} />
              <span>Ativo (exibido em /cursos-complementares e /inicio/cursos-complementares)</span>
            </label>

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
        <AdminEmptyState
          icon="bi-laptop"
          title="Nenhum curso complementar nesta lista"
          description="Cadastre um curso livre ou ajuste o filtro."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Curso</th>
                <th>Categoria</th>
                <th>Acesso</th>
                <th>Tags</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((course) => {
                const meta = complementaryCategoryMeta(course.category);
                const confirming = confirmDeleteId === course.id;
                const busy = isPending && deletingId === course.id;
                return (
                  <tr key={course.id}>
                    <td className="min-w-[260px]">
                      <p className="font-semibold text-white">{course.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{course.platform}</p>
                      <a
                        href={course.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 block max-w-[300px] truncate font-code text-[0.65rem] text-[var(--brand-primary)] hover:underline"
                      >
                        {course.url}
                      </a>
                    </td>
                    <td>
                      <span className="pill">
                        <i className={`bi ${meta.icon}`} aria-hidden="true" /> {meta.label}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          course.access_type === "gratuito"
                            ? "pill pill-success"
                            : course.access_type === "freemium"
                              ? "pill pill-info"
                              : "pill pill-warn"
                        }
                      >
                        {ACCESS_TYPE_LABELS[course.access_type]}
                      </span>
                    </td>
                    <td>
                      {course.tags.length > 0 ? (
                        <div className="flex max-w-[180px] flex-wrap gap-1">
                          {course.tags.map((tag) => (
                            <span key={tag} className="pill">{tag}</span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-subtle)]">—</span>
                      )}
                    </td>
                    <td>
                      <span className={course.is_active ? "pill pill-success" : "pill"}>{course.is_active ? "Ativo" : "Inativo"}</span>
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
                          <span className="text-xs">Excluir “{course.title}”? As tags vinculadas também são removidas.</span>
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

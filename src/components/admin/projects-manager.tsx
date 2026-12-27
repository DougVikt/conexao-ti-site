"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { saveProjectAction, softDeleteProjectAction } from "@/app/(app)/admin/projetos/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateBR } from "@/lib/format";
import { projectStatusLabel, projectStatusPill } from "@/lib/project-utils";
import type { ProjectStatus } from "@/types/database";

export interface AdminProjectRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  repo_url: string;
  github_repo_id: number;
  status: ProjectStatus;
  deleted_at: string | null;
  created_at: string;
  cover_url: string;
}

interface ProjectsManagerProps {
  projects: AdminProjectRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
  filter: string;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; project: AdminProjectRow };

const STATUS_OPTIONS: ProjectStatus[] = ["em_andamento", "concluido", "arquivado"];

export function ProjectsManager({
  projects,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
  filter,
}: ProjectsManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(projects);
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
    setItems(projects);
  }, [projects]);

  const editing = panel.mode === "edit" ? panel.project : null;

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(project: AdminProjectRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", project });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveProjectAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Projeto salvo.");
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
      const result = await softDeleteProjectAction(id);
      setDeletingId(null);
      if (result.ok) {
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Projeto excluído.");
        if (panel.mode === "edit" && panel.project.id === id) setPanel({ mode: "closed" });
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
          {items.length === 1 ? "1 projeto" : `${items.length} projetos`} nesta lista · a capa é sempre gerada pelo Open
          Graph do GitHub
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo projeto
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
        <section className="ct-card ct-card-pad" aria-labelledby="project-form-title">
          <h2 id="project-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar projeto" : "Novo projeto"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            O link precisa ser a URL canônica de um repositório público do GitHub. O servidor consulta a API do GitHub
            para validar e obter o ID único do repositório — não há fila de aprovação.
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <div>
                <label htmlFor="project-title" className="ct-label">Título</label>
                <input
                  id="project-title"
                  name="title"
                  type="text"
                  required
                  maxLength={120}
                  defaultValue={editing?.title ?? ""}
                  className="ct-input"
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="project-status" className="ct-label">Status</label>
                <select id="project-status" name="status" defaultValue={editing?.status ?? "em_andamento"} className="ct-select">
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>{projectStatusLabel(status)}</option>
                  ))}
                </select>
                {fieldErrors.status ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.status}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="project-repo" className="ct-label">Repositório no GitHub</label>
              <input
                id="project-repo"
                name="repo_url"
                type="url"
                required
                maxLength={300}
                defaultValue={editing?.repo_url ?? ""}
                placeholder="https://github.com/usuario/repositorio"
                className="ct-input font-code text-sm"
                aria-invalid={fieldErrors.repo_url ? "true" : undefined}
              />
              {fieldErrors.repo_url ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.repo_url}</p>
              ) : (
                <p className="ct-help">
                  Aceita apenas https://github.com/usuario/repositorio (público). Alterar o repositório revalida na API
                  do GitHub; o slug do projeto é mantido estável.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="project-description" className="ct-label">
                Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional, até 400 caracteres)</span>
              </label>
              <textarea
                id="project-description"
                name="description"
                rows={3}
                maxLength={400}
                defaultValue={editing?.description ?? ""}
                className="ct-textarea"
                aria-invalid={fieldErrors.description ? "true" : undefined}
              />
              {fieldErrors.description ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.description}</p>
              ) : null}
            </div>

            {editing ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={editing.cover_url}
                  alt="Capa atual do projeto"
                  className="h-20 w-36 rounded-md border border-[var(--border-subtle)] object-cover"
                />
                <p className="text-xs text-[var(--text-muted)]">
                  Capa derivada automaticamente de <span className="font-code">{editing.repo_url}</span>. Não há upload de
                  imagem para projetos.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Validando no GitHub…" : editing ? "Salvar alterações" : "Cadastrar projeto"}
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
          icon="bi-diagram-3"
          title={filter === "excluidos" ? "Nenhum projeto excluído" : "Nenhum projeto nesta lista"}
          description="Cadastre um projeto com link público do GitHub ou ajuste o filtro."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Projeto</th>
                <th>Status</th>
                <th>Repositório</th>
                <th>Criado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((project) => {
                const deleted = Boolean(project.deleted_at);
                const confirming = confirmDeleteId === project.id;
                const busy = isPending && deletingId === project.id;
                return (
                  <tr key={project.id}>
                    <td className="min-w-[280px]">
                      <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={project.cover_url}
                          alt=""
                          loading="lazy"
                          className="h-14 w-24 shrink-0 rounded-md border border-[var(--border-subtle)] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white">{project.title}</p>
                          {project.description ? (
                            <p className="clamp-2 mt-0.5 text-xs text-[var(--text-muted)]">{project.description}</p>
                          ) : null}
                          <p className="mt-0.5 font-code text-[0.65rem] text-[var(--text-subtle)]">
                            /{project.slug} · ID GitHub {project.github_repo_id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      {deleted ? (
                        <span className="pill pill-danger">Excluído</span>
                      ) : (
                        <span className={projectStatusPill(project.status)}>{projectStatusLabel(project.status)}</span>
                      )}
                    </td>
                    <td className="max-w-[240px] break-all">
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-code text-xs text-[var(--brand-primary)] hover:underline"
                      >
                        {project.repo_url.replace(/^https:\/\/github\.com\//, "")}
                      </a>
                      <p className="mt-1 text-[0.65rem] text-[var(--text-subtle)]">
                        <i className="bi bi-patch-check" aria-hidden="true" /> GitHub verificado
                      </p>
                    </td>
                    <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                      {formatDateBR(project.created_at)}
                    </td>
                    <td>
                      {!deleted ? (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canUpdate ? (
                              <button
                                type="button"
                                className="btn-cta-secondary btn-sm"
                                onClick={() => openEdit(project)}
                                disabled={isPending}
                              >
                                <i className="bi bi-pencil" aria-hidden="true" /> Editar
                              </button>
                            ) : null}
                            {canDelete ? (
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => setConfirmDeleteId(project.id)}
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
                                Excluir “{project.title}”? A exclusão é lógica e libera a vaga; o repositório continua
                                reservado para evitar duplicidade.
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  onClick={() => handleDelete(project.id)}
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
                        </>
                      ) : (
                        <span className="text-xs text-[var(--text-subtle)]">Sem ações</span>
                      )}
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

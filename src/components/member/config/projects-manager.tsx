"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  createOwnProjectAction,
  deleteOwnProjectAction,
  updateOwnProjectAction,
} from "@/app/(app)/inicio/configuracoes/actions";
import { formatDateBR } from "@/lib/format";
import { PROJECT_STATUS_LABELS, projectStatusPill } from "@/lib/project-utils";
import type { ProjectStatus } from "@/types/database";

export interface OwnProjectItem {
  id: string;
  title: string;
  description: string | null;
  repo_url: string;
  status: ProjectStatus;
  created_at: string;
  coverUrl: string;
}

interface ProjectsManagerProps {
  projects: OwnProjectItem[];
  /** Limite de projetos ativos (5 para `user`); null para admin/super_admin. */
  limit: number | null;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; project: OwnProjectItem };

/** Aba Meus projetos: lista inline + formulário inline de criar/editar + remoção com confirmação. */
export function ProjectsManager({ projects, limit }: ProjectsManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<OwnProjectItem[]>(projects);
  const [panel, setPanel] = useState<PanelState>({ mode: "closed" });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(projects);
  }, [projects]);

  const activeCount = items.length;
  const limitReached = limit !== null && activeCount >= limit;

  function openCreate() {
    if (limitReached) return;
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create" });
  }

  function openEdit(project: OwnProjectItem) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", project });
  }

  function closePanel() {
    setPanel({ mode: "closed" });
    setFieldErrors({});
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const editingId = panel.mode === "edit" ? panel.project.id : null;

    setMessage(null);
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = editingId
        ? await updateOwnProjectAction(null, formData)
        : await createOwnProjectAction(null, formData);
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

  function handleDelete(projectId: string) {
    setMessage(null);
    setError(null);
    setDeletingId(projectId);
    startTransition(async () => {
      const result = await deleteOwnProjectAction(projectId);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== projectId));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Projeto removido.");
        if (panel.mode === "edit" && panel.project.id === projectId) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const editing = panel.mode === "edit" ? panel.project : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-title text-base font-bold text-white">Meus projetos</p>
          <p className="mt-0.5 font-code text-[0.72rem] text-[var(--text-subtle)]">
            {limit !== null ? `${activeCount} de ${limit}` : `${activeCount} ativos`}
          </p>
        </div>
        <button
          type="button"
          className="btn-cta-primary btn-sm"
          onClick={openCreate}
          disabled={limitReached || panel.mode === "create" || isPending}
          aria-expanded={panel.mode === "create"}
        >
          <i className="bi bi-plus-lg" aria-hidden="true" />
          Adicionar projeto
        </button>
      </div>

      {limitReached ? (
        <p className="ct-alert ct-alert-warn text-sm" role="status">
          <i className="bi bi-info-circle" aria-hidden="true" /> Limite de 5 projetos atingido. Remova um antigo para
          adicionar outro.
        </p>
      ) : null}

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
          <h3 id="project-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar projeto" : "Adicionar projeto"}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Informe o link canônico de um repositório público do GitHub. A capa e o selo de verificação são gerados
            automaticamente.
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
                <label htmlFor="project-title" className="ct-label">
                  Título
                </label>
                <input
                  id="project-title"
                  name="title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  defaultValue={editing?.title ?? ""}
                  className="ct-input"
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                  aria-describedby={fieldErrors.title ? "project-title-error" : undefined}
                />
                {fieldErrors.title ? (
                  <p id="project-title-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                    {fieldErrors.title}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="project-status" className="ct-label">
                  Status
                </label>
                <select
                  id="project-status"
                  name="status"
                  defaultValue={editing?.status === "arquivado" ? "em_andamento" : editing?.status ?? "em_andamento"}
                  className="ct-select"
                  aria-invalid={fieldErrors.status ? "true" : undefined}
                >
                  <option value="em_andamento">{PROJECT_STATUS_LABELS.em_andamento}</option>
                  <option value="concluido">{PROJECT_STATUS_LABELS.concluido}</option>
                </select>
                {fieldErrors.status ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                    {fieldErrors.status}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label htmlFor="project-repo" className="ct-label">
                Repositório no GitHub
              </label>
              <input
                id="project-repo"
                name="repo_url"
                type="url"
                inputMode="url"
                required
                maxLength={300}
                placeholder="https://github.com/usuario/repositorio"
                defaultValue={editing?.repo_url ?? ""}
                className="ct-input"
                aria-invalid={fieldErrors.repo_url ? "true" : undefined}
                aria-describedby={fieldErrors.repo_url ? "project-repo-error" : "project-repo-help"}
              />
              {fieldErrors.repo_url ? (
                <p id="project-repo-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {fieldErrors.repo_url}
                </p>
              ) : null}
              <p id="project-repo-help" className="ct-help">
                Apenas link canônico <code>https://github.com/{"{dono}"}/{"{repositorio}"}</code> de repositório
                público existente.
              </p>
            </div>

            <div>
              <label htmlFor="project-description" className="ct-label">
                Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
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
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {fieldErrors.description}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? (
                  <span
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                    aria-hidden="true"
                  />
                ) : (
                  <i className="bi bi-check2" aria-hidden="true" />
                )}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Adicionar projeto"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={closePanel} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <div className="ct-card ct-card-pad text-sm text-[var(--text-muted)]">
          Você ainda não cadastrou projetos. Use o botão “Adicionar projeto” para compartilhar um repositório público
          do GitHub.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((project) => {
            const confirming = confirmDeleteId === project.id;
            const busy = isPending && deletingId === project.id;
            return (
              <li key={project.id} className="ct-card overflow-hidden">
                <div className="grid sm:grid-cols-[220px_1fr]">
                  <Image
                    src={project.coverUrl}
                    alt=""
                    width={1200}
                    height={630}
                    className="project-cover h-full sm:border-b-0 sm:border-r"
                    sizes="(max-width: 640px) 100vw, 220px"
                  />
                  <div className="flex flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={projectStatusPill(project.status)}>
                            {PROJECT_STATUS_LABELS[project.status] ?? project.status}
                          </span>
                          <span className="pill pill-alt">
                            <i className="bi bi-patch-check" aria-hidden="true" />
                            GitHub verificado
                          </span>
                        </div>
                        <h3 className="mt-2 font-title text-base font-bold leading-snug text-white">
                          {project.title}
                        </h3>
                      </div>
                      <span className="font-code text-[0.68rem] text-[var(--text-subtle)]">
                        {formatDateBR(project.created_at)}
                      </span>
                    </div>

                    {project.description ? (
                      <p className="clamp-2 text-sm text-[var(--text-muted)]">{project.description}</p>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost btn-sm"
                      >
                        <i className="bi bi-github" aria-hidden="true" />
                        Ver no GitHub
                        <i className="bi bi-box-arrow-up-right text-[0.7rem]" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        className="btn-cta-secondary btn-sm"
                        onClick={() => openEdit(project)}
                        disabled={isPending}
                      >
                        <i className="bi bi-pencil" aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => setConfirmDeleteId(project.id)}
                        disabled={isPending || confirming}
                        aria-expanded={confirming}
                      >
                        <i className="bi bi-trash3" aria-hidden="true" />
                        Remover
                      </button>
                    </div>

                    {confirming ? (
                      <div
                        className="ct-alert ct-alert-warn flex flex-col gap-3"
                        role="group"
                        aria-label="Confirmação de remoção"
                      >
                        <p className="flex items-start gap-2 text-sm">
                          <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
                          <span>
                            Remover este projeto? Ele sai do site e libera 1 das 5 vagas
                            {limit === null ? " da vitrine" : ""}.
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => handleDelete(project.id)}
                            disabled={busy}
                            aria-busy={busy}
                          >
                            {busy ? "Removendo…" : "Confirmar remoção"}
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
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import Image from "next/image";
import type { PublicProjectData } from "@/lib/data/public";
import { formatDateBR } from "@/lib/format";
import { projectCoverUrl } from "@/lib/github";
import { projectStatusLabel, projectStatusPill } from "@/lib/project-utils";

const STATUS_LABELS = {
  em_andamento: "Em andamento",
  concluido: "Concluído",
  arquivado: "Arquivado",
} as const;

/** Grade de projetos da comunidade com capa Open Graph do GitHub. */
export function ProjectsGrid({ projects }: { projects: PublicProjectData[] }) {
  if (projects.length === 0) {
    return (
      <div className="ct-card ct-card-pad text-center">
        <i className="bi bi-diagram-3 text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Nenhum projeto publicado ainda. Em breve os projetos da comunidade aparecem aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <article key={project.id} className="ct-card ct-card-hover flex flex-col overflow-hidden">
          <Image
            src={projectCoverUrl(project.repo_url)}
            alt=""
            width={1200}
            height={600}
            className="project-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
          />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={projectStatusPill(project.status)}>
                {STATUS_LABELS[project.status] ?? projectStatusLabel(project.status)}
              </span>
              <span className="pill pill-alt">
                <i className="bi bi-patch-check" aria-hidden="true" />
                GitHub verificado
              </span>
            </div>
            <h2 className="font-title text-base font-bold leading-snug text-white">{project.title}</h2>
            {project.description ? (
              <p className="clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">{project.description}</p>
            ) : null}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={project.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-[var(--brand-primary)] hover:underline"
              >
                <i className="bi bi-github" aria-hidden="true" />
                Ver no GitHub
                <i className="bi bi-box-arrow-up-right text-[0.7rem]" aria-hidden="true" />
              </a>
              <span className="font-code text-[0.66rem] text-[var(--text-subtle)]">
                {formatDateBR(project.created_at)}
              </span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

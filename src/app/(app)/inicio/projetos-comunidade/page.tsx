import type { Metadata } from "next";
import Link from "next/link";
import { ProjectsGrid } from "@/components/content/projects-grid";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getPublicProjects } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Projetos da comunidade — Conexão TI",
};

export default async function InicioProjetosComunidadePage() {
  await requireActiveProfileOrRedirect("/inicio/projetos-comunidade");
  const projects = await getPublicProjects();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Explorar
          </p>
          <h1 className="page-title mt-2">Projetos da comunidade</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
            Repositórios públicos do GitHub compartilhados por alunos e membros da Conexão TI. A capa e o selo de
            verificação são gerados a partir do próprio repositório.
          </p>
        </div>
        <Link href="/inicio/configuracoes?aba=projetos" className="btn-cta-primary btn-sm shrink-0 self-start">
          <i className="bi bi-plus-lg" aria-hidden="true" />
          Adicionar projeto
        </Link>
      </header>
      <ProjectsGrid projects={projects} />
    </div>
  );
}

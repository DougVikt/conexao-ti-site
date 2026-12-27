import type { Metadata } from "next";
import Link from "next/link";
import { ProjectsGrid } from "@/components/content/projects-grid";
import { getPublicProjects } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.projetos, path: "/projetos" });

export default async function ProjetosPage() {
  const projects = await getPublicProjects();

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Colabore</span>
        </div>
        <h1 className="hero-title-gradient">Projetos Compartilhados</h1>
        <p className="hero-subtitle mt-4">
          Repositórios, ferramentas e iniciativas construídas pela comunidade. Cada projeto é aberto e pode ser
          contribuído diretamente no GitHub.
        </p>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="projetos-lista-titulo">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="section-eyebrow mb-1.5">
              <span className="section-eyebrow__num">02</span>
              <span className="section-eyebrow__line" />
              <span>Repositórios da comunidade</span>
            </div>
            <h2 id="projetos-lista-titulo" className="font-title text-xl font-bold text-white">
              Projetos publicados
            </h2>
          </div>
          <Link href="/login" className="btn-ghost btn-sm">
            <i className="bi bi-plus-lg" aria-hidden="true" /> Entrar para cadastrar seu projeto
          </Link>
        </div>
        <ProjectsGrid projects={projects} />
      </section>
    </div>
  );
}

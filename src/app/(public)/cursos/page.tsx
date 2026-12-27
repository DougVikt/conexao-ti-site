import type { Metadata } from "next";
import Link from "next/link";
import { CursosView } from "@/components/content/cursos-view";
import { getCoursesWithCurriculum } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.cursos, path: "/cursos" });

export default async function CursosPage() {
  const courses = await getCoursesWithCurriculum();
  const totalAreas = new Set(courses.map((course) => course.area)).size;

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Guia de carreiras</span>
        </div>
        <h1 className="hero-title-gradient">Qual curso de TI combina com você?</h1>
        <p className="hero-subtitle mt-4">
          Conheça os caminhos mais comuns da área: o que cada curso ensina, quanto tempo dura, onde você pode trabalhar
          e qual é o ponto forte de cada formação. As durações são referências e podem variar conforme a instituição.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm text-[var(--text-muted)]">
          <span className="pill">
            <i className="bi bi-mortarboard" aria-hidden="true" /> {courses.length} cursos mapeados
          </span>
          <span className="pill">
            <i className="bi bi-diagram-3" aria-hidden="true" /> {totalAreas} grandes áreas
          </span>
          <span className="pill">
            <i className="bi bi-clock-history" aria-hidden="true" /> 2,5 a 5 anos de formação
          </span>
        </div>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="cursos-lista-titulo">
        <div>
          <div className="section-eyebrow mb-1.5">
            <span className="section-eyebrow__num">02</span>
            <span className="section-eyebrow__line" />
            <span>Cursos de graduação</span>
          </div>
          <h2 id="cursos-lista-titulo" className="font-title text-xl font-bold text-white">
            Explore os cursos
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Use a busca ou filtre por área para encontrar o curso com a sua cara.
          </p>
        </div>
        <CursosView courses={courses} />
      </section>

      <div className="ct-card ct-card-pad mt-10 text-center">
        <div className="section-eyebrow mb-2 justify-center">
          <span className="section-eyebrow__num">03</span>
          <span className="section-eyebrow__line" />
          <span>Continue estudando</span>
        </div>
        <h2 className="font-title text-xl font-bold text-white">A graduação é o começo. Que tal estudar por fora?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-muted)]">
          Conheça cursos livres e recursos complementares gratuitos e pagos para acelerar sua formação.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/cursos-complementares" className="btn-cta-primary btn-sm">
            <i className="bi bi-laptop" aria-hidden="true" /> Ver cursos livres
          </Link>
          <Link href="/biblioteca" className="btn-cta-secondary btn-sm">
            <i className="bi bi-journal-bookmark" aria-hidden="true" /> Conhecer a biblioteca
          </Link>
        </div>
      </div>
    </div>
  );
}

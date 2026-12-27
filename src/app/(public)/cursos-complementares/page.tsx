import type { Metadata } from "next";
import Link from "next/link";
import { ComplementaryView } from "@/components/content/complementary-view";
import { getComplementaryCoursesWithTags } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  ...PUBLIC_TITLES.cursosComplementares,
  path: "/cursos-complementares",
});

export default async function CursosComplementaresPage() {
  const courses = await getComplementaryCoursesWithTags(true);

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Curadoria de cursos</span>
        </div>
        <h1 className="hero-title-gradient">Cursos Livres e Complementares</h1>
        <p className="hero-subtitle mt-4">
          Cursos livres e recursos complementares para estudantes de TI: programação, dados, cloud, segurança, gestão,
          inglês e design, com opções gratuitas e pagas.
        </p>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="complementares-lista-titulo">
        <div>
          <div className="section-eyebrow mb-1.5">
            <span className="section-eyebrow__num">02</span>
            <span className="section-eyebrow__line" />
            <span>Curadoria de cursos</span>
          </div>
          <h2 id="complementares-lista-titulo" className="font-title text-xl font-bold text-white">
            Recursos para estudar por fora
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Filtre por área, busque por tecnologia ou mostre apenas opções com acesso gratuito.
          </p>
        </div>
        <ComplementaryView courses={courses} />
      </section>

      <div className="ct-card ct-card-pad mt-10 text-center">
        <div className="section-eyebrow mb-2 justify-center">
          <span className="section-eyebrow__num">03</span>
          <span className="section-eyebrow__line" />
          <span>Continue estudando</span>
        </div>
        <h2 className="font-title text-xl font-bold text-white">Escolheu o curso? Agora organize seus estudos.</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-muted)]">
          Acesse a biblioteca coletiva de materiais ou conheça os cursos de graduação da região.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/biblioteca" className="btn-cta-primary btn-sm">
            <i className="bi bi-journal-bookmark" aria-hidden="true" /> Acessar a biblioteca
          </Link>
          <Link href="/cursos" className="btn-cta-secondary btn-sm">
            <i className="bi bi-mortarboard" aria-hidden="true" /> Cursos de graduação
          </Link>
        </div>
      </div>
    </div>
  );
}

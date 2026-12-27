import type { Metadata } from "next";
import { ComplementaryView } from "@/components/content/complementary-view";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getComplementaryCoursesWithTags } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Cursos complementares — Conexão TI",
};

export default async function InicioCursosComplementaresPage() {
  await requireActiveProfileOrRedirect("/inicio/cursos-complementares");
  const courses = await getComplementaryCoursesWithTags(true);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Estudos
        </p>
        <h1 className="page-title mt-2">Cursos complementares</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
          Cursos livres, plataformas e recursos por área para complementar a graduação — com opções gratuitas, freemium
          e pagas.
        </p>
      </header>
      <ComplementaryView courses={courses} />
    </div>
  );
}

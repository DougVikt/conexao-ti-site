import type { Metadata } from "next";
import { CursosView } from "@/components/content/cursos-view";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getCoursesWithCurriculum } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Cursos — Conexão TI",
};

export default async function InicioCursosPage() {
  await requireActiveProfileOrRedirect("/inicio/cursos");
  const courses = await getCoursesWithCurriculum();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Estudos
        </p>
        <h1 className="page-title mt-2">Cursos de graduação</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
          Conheça os cursos de TI da região: objetivos, duração, grade curricular, áreas de atuação e pontos fortes para
          escolher com segurança.
        </p>
      </header>
      <CursosView courses={courses} />
    </div>
  );
}

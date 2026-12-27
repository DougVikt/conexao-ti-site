import type { Metadata } from "next";
import Link from "next/link";
import { TeamGrid } from "@/components/content/team-grid";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getTeamMembers } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "ADMs — Conexão TI",
};

export default async function InicioAdmsPage() {
  await requireActiveProfileOrRedirect("/inicio/adms");
  const members = await getTeamMembers(true);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Explorar
          </p>
          <h1 className="page-title mt-2">ADMs da comunidade</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
            Quem cuida da coordenação, moderação, conteúdo, eventos e projetos da Conexão TI.
          </p>
        </div>
        <Link href="/inicio/duvidas" className="btn-cta-secondary btn-sm shrink-0 self-start">
          <i className="bi bi-patch-question" aria-hidden="true" />
          Falar com a equipe
        </Link>
      </header>
      <TeamGrid members={members} />
    </div>
  );
}

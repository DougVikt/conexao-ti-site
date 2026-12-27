import type { Metadata } from "next";
import { TeamGrid } from "@/components/content/team-grid";
import { getTeamMembers } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.adms, path: "/adms" });

export default async function AdmsPage() {
  const members = await getTeamMembers(true);

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Quem faz acontecer</span>
        </div>
        <h1 className="hero-title-gradient">ADMs da Comunidade</h1>
        <p className="hero-subtitle mt-4">
          Conheça quem administra a Conexão TI: coordenação, moderação, conteúdo, eventos e projetos. São essas pessoas
          que mantêm a comunidade ativa todos os dias.
        </p>
      </header>

      <section aria-label="Equipe de administradores">
        <TeamGrid members={members} />
      </section>

      <div className="ct-card ct-card-pad mt-10 text-center">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">02</span>
          <span className="section-eyebrow__line" />
          <span>Participar</span>
        </div>
        <h2 className="mb-2 font-title text-2xl font-bold text-white">Quer ajudar a comunidade?</h2>
        <p className="mx-auto mb-5 max-w-xl text-sm text-[var(--text-muted)]">
          A coordenação está sempre aberta a novos apoios: moderação, materiais, eventos e projetos. Fale com a gente
          pelos canais oficiais.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a
            href="https://discord.gg/K5qquv4TfA"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cta-primary"
          >
            <i className="bi bi-discord" aria-hidden="true" /> Falar no Discord
          </a>
          <a
            href="https://www.instagram.com/conexaoti_/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cta-secondary"
          >
            <i className="bi bi-instagram" aria-hidden="true" /> Chamar no Instagram
          </a>
        </div>
      </div>
    </div>
  );
}

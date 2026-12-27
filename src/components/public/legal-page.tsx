import type { ReactNode } from "react";

interface LegalPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  updatedAt?: string;
  children: ReactNode;
}

/**
 * Moldura das páginas institucionais/legais (Termos, Privacidade).
 * O conteúdo interno usa as classes `.legal-content` / `.legal-section`
 * definidas em globals.css.
 */
export function LegalPage({ eyebrow, title, intro, updatedAt, children }: LegalPageProps) {
  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>{eyebrow}</span>
        </div>
        <h1 className="hero-title-gradient">{title}</h1>
        <p className="hero-subtitle mt-4">{intro}</p>
        {updatedAt ? <p className="legal-updated">Última atualização: {updatedAt}</p> : null}
      </header>

      <article className="legal-content ct-card ct-card-pad mx-auto max-w-4xl">{children}</article>
    </div>
  );
}

interface LegalSectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

export function LegalSection({ id, title, children }: LegalSectionProps) {
  const headingId = `${id}-titulo`;
  return (
    <section id={id} aria-labelledby={headingId} className="legal-section">
      <h2 id={headingId}>{title}</h2>
      {children}
    </section>
  );
}

import type { Metadata } from "next";
import { LibraryView } from "@/components/content/library-view";
import { getLibraryItems } from "@/lib/data/public";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.biblioteca, path: "/biblioteca" });

export default async function BibliotecaPage() {
  // Vitrine pública: itens e descrições, sem expor arquivos nem links de download.
  const items = await getLibraryItems({ includeFiles: false });

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Materiais por disciplina</span>
        </div>
        <h1 className="hero-title-gradient">Biblioteca de Materiais &amp; Aulas</h1>
        <p className="hero-subtitle mt-4">
          Resumos, slides, provas anteriores e materiais de apoio organizados por matéria. A vitrine é aberta a todos;
          o download dos arquivos fica disponível para membros ativos da comunidade.
        </p>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="biblioteca-lista-titulo">
        <div>
          <div className="section-eyebrow mb-1.5">
            <span className="section-eyebrow__num">02</span>
            <span className="section-eyebrow__line" />
            <span>Pastas por matéria</span>
          </div>
          <h2 id="biblioteca-lista-titulo" className="font-title text-xl font-bold text-white">
            Materiais da comunidade
          </h2>
        </div>
        <LibraryView items={items} mode="public" />
      </section>
    </div>
  );
}

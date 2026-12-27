import type { Metadata } from "next";
import { LibraryView } from "@/components/content/library-view";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getLibraryItems } from "@/lib/data/public";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Biblioteca — Conexão TI",
};

const DOWNLOAD_ERRORS: Record<string, string> = {
  arquivo: "Arquivo não encontrado ou indisponível para download.",
  limite: "Muitos downloads em pouco tempo. Aguarde um instante e tente novamente.",
  indisponivel: "O download está temporariamente indisponível. Tente novamente em instantes.",
};

function resolveError(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  return DOWNLOAD_ERRORS[raw] ?? "Não foi possível iniciar o download. Tente novamente.";
}

export default async function InicioBibliotecaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireActiveProfileOrRedirect("/inicio/biblioteca");
  const params = await searchParams;
  const items = await getLibraryItems({ includeFiles: true });
  const initialError = resolveError(params.erro);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Meu espaço
        </p>
        <h1 className="page-title mt-2">Biblioteca</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
          Resumos, slides, provas e exercícios organizados por matéria. Os downloads ficam disponíveis apenas para
          membros ativos e usam links temporários e seguros.
        </p>
      </header>
      <LibraryView items={items} mode="member" initialError={initialError} />
    </div>
  );
}

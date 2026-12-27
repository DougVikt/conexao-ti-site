import Link from "next/link";

export const metadata = {
  title: "Página não encontrada — Conexão TI",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center justify-center px-4 py-16 text-center">
      <p className="section-eyebrow">
        <span className="section-eyebrow__num">{"//"}</span> Erro 404
      </p>
      <h1 className="page-title mt-3">Página não encontrada</h1>
      <p className="mx-auto mt-3 max-w-md text-sm text-[var(--text-muted)]">
        O endereço que você tentou acessar não existe ou foi movido. Volte para a página inicial para continuar
        navegando.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-cta-primary">
          <i className="bi bi-house" aria-hidden="true" /> Ir para a página inicial
        </Link>
        <Link href="/login" className="btn-cta-secondary">
          <i className="bi bi-box-arrow-in-right" aria-hidden="true" /> Entrar
        </Link>
      </div>
    </main>
  );
}

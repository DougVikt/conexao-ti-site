import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="conteudo" className="min-h-dvh flex flex-col items-center justify-center px-4 py-10">
      <div className="mb-5 flex flex-col items-center gap-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-xl px-2 py-1"
          aria-label="Conexão TI — voltar à página inicial"
        >
          <Image src="/logo-128.png" alt="" width={42} height={42} className="rounded-full object-contain" priority />
          <span className="font-title text-xl font-bold text-white">Conexão TI</span>
        </Link>
        <p className="text-[0.78rem] text-[var(--text-subtle)]">Comunidade de ADS, Sistemas e Redes</p>
      </div>

      <div className="auth-card page-enter">{children}</div>

      <p className="mt-5 max-w-md text-center text-[0.75rem] leading-relaxed text-[var(--text-subtle)]">
        Ao entrar ou criar conta, você concorda com os{" "}
        <Link
          href="/termos"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Termos de Uso
        </Link>{" "}
        e declara ciência da{" "}
        <Link
          href="/privacidade"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Política de Privacidade
        </Link>
        . Use a comunidade com respeito e colaboração.
      </p>

      <nav
        aria-label="Links institucionais"
        className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.75rem] text-[var(--text-subtle)]"
      >
        <Link href="/sobre" className="transition-colors hover:text-[var(--brand-primary)]">
          Sobre
        </Link>
        <Link href="/contato" className="transition-colors hover:text-[var(--brand-primary)]">
          Suporte e contato
        </Link>
      </nav>
    </main>
  );
}

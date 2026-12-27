import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { createClient } from "@/lib/supabase/server";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Redefinir senha — Conexão TI",
};

async function hasRecoverySession(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

export default async function RedefinirSenhaPage() {
  const authenticated = await hasRecoverySession();

  if (!authenticated) {
    return (
      <section aria-labelledby="reset-title" className="flex flex-col gap-5">
        <header className="text-center">
          <h1 id="reset-title" className="font-title text-[1.5rem] font-bold leading-tight text-white">
            Redefinir senha
          </h1>
        </header>
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Seu link de redefinição expirou ou é inválido. Solicite um novo link em &ldquo;Esqueci minha senha&rdquo;.
          </span>
        </div>
        <Link href="/recuperar-senha" className="btn-cta-primary w-full">
          <i className="bi bi-envelope-arrow-up" aria-hidden="true" />
          Solicitar novo link
        </Link>
        <Link href="/login" className="btn-ghost w-full">
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Voltar para o login
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="reset-title" className="flex flex-col gap-5">
      <header className="text-center">
        <h1 id="reset-title" className="font-title text-[1.5rem] font-bold leading-tight text-white">
          Redefinir senha
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Escolha uma nova senha para sua conta. Ao salvar, você entra automaticamente.
        </p>
      </header>
      <ResetPasswordForm />
    </section>
  );
}

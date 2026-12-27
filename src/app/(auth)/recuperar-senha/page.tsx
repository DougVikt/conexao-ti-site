import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Recuperar senha — Conexão TI",
};

export default function RecuperarSenhaPage() {
  return (
    <section aria-labelledby="forgot-title" className="flex flex-col gap-5">
      <header className="text-center">
        <h1 id="forgot-title" className="font-title text-[1.5rem] font-bold leading-tight text-white">
          Recuperar senha
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Informe o e-mail da sua conta e enviaremos um link para redefinir sua senha.
        </p>
      </header>
      <ForgotPasswordForm />
    </section>
  );
}

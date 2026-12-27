"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction } from "@/app/(auth)/actions";
import { LogoutButton } from "@/components/auth/logout-button";

interface AccountCardProps {
  email: string;
}

/** Aba Conta: e-mail somente leitura, redefinição de senha e sair. */
export function AccountCard({ email }: AccountCardProps) {
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, null);

  return (
    <div className="flex flex-col gap-5">
      <section className="ct-card ct-card-pad" aria-labelledby="conta-email-title">
        <h2 id="conta-email-title" className="font-title text-lg font-bold text-white">
          E-mail da conta
        </h2>
        <div className="mt-4">
          <label htmlFor="conta-email" className="ct-label">
            E-mail
          </label>
          <input id="conta-email" type="email" value={email} readOnly disabled className="ct-input opacity-80" />
          <p className="ct-help">
            O e-mail fica no Supabase Auth e é usado para login e recuperação de senha. Não é possível alterá-lo por
            aqui.
          </p>
        </div>
      </section>

      <section className="ct-card ct-card-pad" aria-labelledby="conta-senha-title">
        <h2 id="conta-senha-title" className="font-title text-lg font-bold text-white">
          Alterar senha
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Enviaremos um link de redefinição para o e-mail da sua conta. O link expira em pouco tempo e só pode ser usado
          uma vez.
        </p>

        <form action={formAction} className="mt-4 flex flex-col gap-3">
          <input type="hidden" name="email" value={email} />
          <div aria-live="polite" className="flex flex-col gap-2">
            {state?.ok ? (
              <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
                <i className="bi bi-envelope-check mt-0.5 shrink-0" aria-hidden="true" />
                <span>{state.message ?? "Se o e-mail existir, enviaremos o link de redefinição."}</span>
              </div>
            ) : null}
            {state && !state.ok ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{state.message}</span>
              </div>
            ) : null}
          </div>
          <div>
            <button type="submit" className="btn-cta-secondary btn-sm" disabled={isPending} aria-busy={isPending}>
              {isPending ? (
                <span
                  className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
              ) : (
                <i className="bi bi-envelope-arrow-up" aria-hidden="true" />
              )}
              {isPending ? "Enviando…" : "Enviar link de redefinição"}
            </button>
          </div>
        </form>
      </section>

      <section className="ct-card ct-card-pad" aria-labelledby="conta-privacidade-title">
        <h2 id="conta-privacidade-title" className="font-title text-lg font-bold text-white">
          Privacidade e seus dados
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Saiba como tratamos seus dados pessoais e como exercer seus direitos previstos na LGPD. Para solicitar a
          inativação ou exclusão da conta, fale com a administração pelo canal de suporte.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/privacidade" className="btn-cta-secondary btn-sm">
            <i className="bi bi-shield-lock" aria-hidden="true" /> Política de Privacidade
          </Link>
          <Link href="/contato" className="btn-cta-secondary btn-sm">
            <i className="bi bi-life-preserver" aria-hidden="true" /> Suporte e LGPD
          </Link>
        </div>
      </section>

      <section className="ct-card ct-card-pad" aria-labelledby="conta-sessao-title">
        <h2 id="conta-sessao-title" className="font-title text-lg font-bold text-white">
          Sessão
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Encerra a sessão neste dispositivo e nas outras abas abertas. Para solicitar a inativação ou exclusão da
          conta, use o canal de Suporte e LGPD.
        </p>
        <div className="mt-4">
          <LogoutButton className="btn-danger btn-sm" label="Sair da conta" />
        </div>
      </section>
    </div>
  );
}

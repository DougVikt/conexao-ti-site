"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { requestPasswordResetAction } from "@/app/(auth)/actions";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state) alertRef.current?.focus({ preventScroll: true });
  }, [state]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <div
          ref={alertRef}
          tabIndex={-1}
          className="ct-alert ct-alert-success flex items-start gap-2 outline-none"
          role="status"
          aria-live="polite"
        >
          <i className="bi bi-envelope-check mt-0.5 shrink-0" aria-hidden="true" />
          <span>{state.message}</span>
        </div>
        <Link href="/login" className="btn-cta-secondary w-full">
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state && !state.ok && state.code !== "validation_error" ? (
        <div
          ref={alertRef}
          tabIndex={-1}
          className="ct-alert ct-alert-error flex items-start gap-2 outline-none"
          role="alert"
          aria-live="assertive"
        >
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="forgot-email" className="ct-label">
          E-mail da conta
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          required
          className="ct-input"
          placeholder="voce@email.com"
          aria-invalid={fieldErrors.email ? "true" : undefined}
          aria-describedby={fieldErrors.email ? "forgot-email-error" : "forgot-email-help"}
        />
        {fieldErrors.email ? (
          <p id="forgot-email-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.email}
          </p>
        ) : null}
        <p id="forgot-email-help" className="ct-help">
          Enviaremos um link para você criar uma nova senha. O link expira em pouco tempo e só pode ser usado uma vez.
        </p>
      </div>

      <button type="submit" className="btn-cta-primary w-full" disabled={isPending} aria-busy={isPending}>
        {isPending ? (
          <>
            <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            Enviando…
          </>
        ) : (
          <>
            <i className="bi bi-envelope-arrow-up" aria-hidden="true" />
            Enviar link de redefinição
          </>
        )}
      </button>

      <Link href="/login" className="btn-ghost w-full">
        <i className="bi bi-arrow-left" aria-hidden="true" />
        Voltar para o login
      </Link>
    </form>
  );
}

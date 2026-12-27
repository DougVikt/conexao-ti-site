"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { resetPasswordAction } from "@/app/(auth)/actions";
import { PasswordInput, PasswordStrengthMeter } from "./form-controls";

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(resetPasswordAction, null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state && !state.ok) alertRef.current?.focus({ preventScroll: true });
  }, [state]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const generalError = state && !state.ok && !state.fieldErrors ? state.message : null;
  const recoveryInvalid = state && !state.ok && state.code === "recovery_invalid";

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {generalError ? (
        <div
          ref={alertRef}
          tabIndex={-1}
          className="ct-alert ct-alert-error flex items-start gap-2 outline-none"
          role="alert"
          aria-live="assertive"
        >
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-2">
            <span>{generalError}</span>
            {recoveryInvalid ? (
              <Link href="/recuperar-senha" className="font-semibold underline">
                Solicitar novo link de redefinição
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {state && !state.ok && state.code === "validation_error" ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <div>
        <PasswordInput
          id="reset-password"
          name="password"
          label="Nova senha"
          autoComplete="new-password"
          autoFocus
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
          help="De 8 a 72 caracteres."
        />
        <PasswordStrengthMeter password={password} />
      </div>

      <PasswordInput
        id="reset-password-confirm"
        name="password_confirm"
        label="Confirmar nova senha"
        autoComplete="new-password"
        required
        maxLength={72}
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
        error={fieldErrors.password_confirm}
      />

      <button type="submit" className="btn-cta-primary w-full" disabled={isPending} aria-busy={isPending}>
        {isPending ? (
          <>
            <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            Salvando…
          </>
        ) : (
          <>
            <i className="bi bi-shield-lock" aria-hidden="true" />
            Definir nova senha
          </>
        )}
      </button>
    </form>
  );
}

"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  error?: string;
  help?: string;
  hint?: React.ReactNode;
}

/**
 * Campo de senha com botão mostrar/ocultar e suporte completo a
 * label, aria-invalid, aria-describedby e mensagem de erro inline.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { label, error, help, hint, id, name, className, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? `pw-${generatedId}`;
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const [visible, setVisible] = useState(false);
  const describedBy = [error ? errorId : null, help || hint ? helpId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label htmlFor={inputId} className="ct-label !mb-0">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative">
        <input
          {...rest}
          ref={ref}
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          className={`ct-input pr-12 ${className ?? ""}`}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-white/5"
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          tabIndex={-1}
          title={visible ? "Ocultar senha" : "Mostrar senha"}
        >
          <i className={`bi ${visible ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p id={errorId} className="mt-1 text-[0.8rem] text-red-300" role="alert">
          {error}
        </p>
      ) : null}
      {help || hint ? (
        <p id={helpId} className="ct-help">
          {help ?? hint}
        </p>
      ) : null}
    </div>
  );
});

/** Medidor simples de força de senha (comprimento + variedade). */
export function passwordStrength(password: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!password) return { score: 0, label: "Digite uma senha" };
  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) points += 1;
  if (password.length < 8) points = Math.min(points, 1);
  const score = Math.min(points, 4) as 0 | 1 | 2 | 3 | 4;
  const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"] as const;
  return { score, label: labels[score] };
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  const barColors = ["bg-white/10", "bg-red-400", "bg-amber-400", "bg-sky-400", "bg-emerald-400"] as const;
  return (
    <div className="mt-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-1.5 rounded-full transition-colors ${step <= score ? barColors[score] : "bg-white/10"}`}
          />
        ))}
      </div>
      <p className="ct-help">
        Força da senha: <span className="text-[var(--text-muted)]">{label}</span> — use 8+ caracteres, letras e números.
      </p>
    </div>
  );
}

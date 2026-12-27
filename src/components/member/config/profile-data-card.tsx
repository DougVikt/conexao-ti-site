"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateNameAction } from "@/app/(app)/inicio/configuracoes/actions";
import { PROFILE_TYPE_LABELS } from "@/lib/profile-labels";

interface ProfileDataCardProps {
  fullName: string;
  email: string;
  profileType: "user" | "admin" | "super_admin";
  groupName: string | null;
  memberSince: string;
}

/** Card Dados pessoais: nome editável; e-mail, tipo, grupo e data somente leitura. */
export function ProfileDataCard({ fullName, email, profileType, groupName, memberSince }: ProfileDataCardProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(updateNameAction, null);
  const [name, setName] = useState(fullName);

  useEffect(() => {
    setName(fullName);
  }, [fullName]);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const changed = name.trim() !== fullName.trim();

  return (
    <section className="ct-card ct-card-pad" aria-labelledby="dados-pessoais-title">
      <h2 id="dados-pessoais-title" className="font-title text-lg font-bold text-white">
        Dados pessoais
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Seu nome aparece na topbar e no que for exibido para a comunidade.
      </p>

      <form action={formAction} className="mt-5 flex flex-col gap-4" noValidate>
        {state?.ok ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status" aria-live="polite">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{state.message ?? "Dados salvos."}</span>
          </div>
        ) : null}
        {state && !state.ok && state.code !== "validation_error" ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{state.message}</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="perfil-full-name" className="ct-label">
            Nome completo
          </label>
          <input
            id="perfil-full-name"
            name="full_name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="ct-input"
            aria-invalid={fieldErrors.full_name ? "true" : undefined}
            aria-describedby={fieldErrors.full_name ? "perfil-full-name-error" : undefined}
          />
          {fieldErrors.full_name ? (
            <p id="perfil-full-name-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
              {fieldErrors.full_name}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="perfil-email" className="ct-label">
              E-mail
            </label>
            <input id="perfil-email" type="email" value={email} readOnly disabled className="ct-input opacity-80" />
            <p className="ct-help">Somente leitura — usado para login e recuperação de senha.</p>
          </div>
          <div>
            <span className="ct-label">Tipo de perfil</span>
            <p className="ct-input flex min-h-[44px] items-center opacity-90" aria-readonly="true">
              {PROFILE_TYPE_LABELS[profileType]}
            </p>
          </div>
          {profileType === "user" ? (
            <div>
              <span className="ct-label">Grupo</span>
              <p className="ct-input flex min-h-[44px] items-center opacity-90" aria-readonly="true">
                {groupName ?? "Sem grupo"}
              </p>
            </div>
          ) : null}
          <div>
            <span className="ct-label">Membro desde</span>
            <p className="ct-input flex min-h-[44px] items-center opacity-90" aria-readonly="true">
              {memberSince}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending || !changed} aria-busy={isPending}>
            {isPending ? (
              <span
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden="true"
              />
            ) : (
              <i className="bi bi-check2" aria-hidden="true" />
            )}
            {isPending ? "Salvando…" : "Salvar dados"}
          </button>
          {!changed ? (
            <span className="text-xs text-[var(--text-subtle)]">Altere o nome para habilitar o salvamento.</span>
          ) : null}
        </div>
      </form>
    </section>
  );
}

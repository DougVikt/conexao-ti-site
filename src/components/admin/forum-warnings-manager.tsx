"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { createForumWarningAction } from "@/app/(app)/admin/forum/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { FORUM_BASE, FORUM_REASON_MAX, FORUM_REASON_MIN, FORUM_ROLE_LABELS } from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";
import type { ForumWarningView } from "@/lib/forum";

export interface WarnableMemberOption {
  id: string;
  fullName: string;
  profileType: string;
}

interface ForumWarningsManagerProps {
  members: WarnableMemberOption[];
  warnings: ForumWarningView[];
  canUpdate: boolean;
}

/** Formulário e histórico de advertências do fórum. */
export function ForumWarningsManager({ members, warnings, canUpdate }: ForumWarningsManagerProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(createForumWarningAction, null);
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (state?.ok) {
      setUserId("");
      setReason("");
      router.refresh();
    }
  }, [state, router]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const generalError =
    state && !state.ok && Object.keys(fieldErrors).length === 0 ? state.message : null;

  return (
    <div className="flex flex-col gap-5">
      {canUpdate ? (
        <form action={formAction} className="ct-card ct-card-pad flex flex-col gap-4" noValidate>
          <div>
            <h2 className="font-title text-lg font-bold text-white">Aplicar advertência</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              A advertência fica registrada no histórico de moderação e não suspende nem inativa a conta. Admins
              advertem usuários; o Super Admin pode advertir admins e usuários.
            </p>
          </div>

          <div aria-live="polite" className="flex flex-col gap-2">
            {state?.ok ? (
              <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
                <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
                <span>{state.message ?? "Advertência registrada."}</span>
              </div>
            ) : null}
            {generalError ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{generalError}</span>
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="forum-warning-user" className="ct-label">
                Membro advertido
              </label>
              <select
                id="forum-warning-user"
                name="user_id"
                required
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                className="ct-select"
                aria-invalid={fieldErrors.user_id ? "true" : undefined}
                aria-describedby={fieldErrors.user_id ? "forum-warning-user-error" : undefined}
              >
                <option value="" disabled>
                  Selecione um membro…
                </option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName} — {FORUM_ROLE_LABELS[member.profileType as keyof typeof FORUM_ROLE_LABELS] ?? "Membro"}
                  </option>
                ))}
              </select>
              {fieldErrors.user_id ? (
                <p id="forum-warning-user-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {fieldErrors.user_id}
                </p>
              ) : (
                <p className="ct-help">
                  Não é possível advertir a si mesmo. A suspensão de conta fica em{" "}
                  <Link href="/admin/usuarios" className="text-[var(--brand-primary)] hover:underline">
                    Usuários
                  </Link>
                  .
                </p>
              )}
            </div>
            <div>
              <label htmlFor="forum-warning-reason" className="ct-label">
                Motivo
              </label>
              <textarea
                id="forum-warning-reason"
                name="reason"
                required
                rows={3}
                maxLength={FORUM_REASON_MAX}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="ct-textarea"
                placeholder="Descreva objetivamente o motivo da advertência…"
                aria-invalid={fieldErrors.reason ? "true" : undefined}
                aria-describedby={fieldErrors.reason ? "forum-warning-reason-error" : "forum-warning-reason-help"}
              />
              {fieldErrors.reason ? (
                <p id="forum-warning-reason-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {fieldErrors.reason}
                </p>
              ) : (
                <p id="forum-warning-reason-help" className="ct-help">
                  De {FORUM_REASON_MIN} a {FORUM_REASON_MAX} caracteres. Evite dados sensíveis no motivo.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="btn-cta-primary btn-sm"
              disabled={isPending || members.length === 0}
              aria-busy={isPending}
            >
              {isPending ? <PendingSpinner /> : <i className="bi bi-exclamation-triangle" aria-hidden="true" />}
              {isPending ? "Registrando…" : "Registrar advertência"}
            </button>
            {members.length === 0 ? (
              <span className="text-xs text-[var(--text-subtle)]">
                Nenhum membro elegível para advertência.
              </span>
            ) : null}
          </div>
        </form>
      ) : (
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="status">
          <i className="bi bi-info-circle mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Você tem acesso ao módulo Fórum, mas sem a ação <strong>update</strong>: é possível consultar denúncias,
            advertências e histórico, mas não aplicar advertências nem resolver denúncias.
          </span>
        </div>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="forum-warnings-history-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="forum-warnings-history-title" className="font-title text-lg font-bold text-white">
            Advertências registradas
          </h2>
          <span className="forum-table__muted">
            {warnings.length === 1 ? "1 advertência" : `${warnings.length} advertências`}
          </span>
        </div>

        {warnings.length === 0 ? (
          <AdminEmptyState
            icon="bi-exclamation-triangle"
            title="Nenhuma advertência registrada"
            description="As advertências aplicadas pela equipe do fórum aparecem aqui, com o membro, o motivo, quem aplicou e a data."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {warnings.map((warning) => (
              <li key={warning.id} className="ct-card ct-card-pad">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-white">
                      <strong>{warning.userName}</strong>
                      {warning.userId ? (
                        <>
                          {" "}
                          <Link
                            href={`${FORUM_BASE}/membros/${warning.userId}`}
                            className="text-xs text-[var(--brand-primary)] hover:underline"
                          >
                            ver perfil
                          </Link>
                        </>
                      ) : null}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-[var(--text-muted)]">{warning.reason}</p>
                    <p className="forum-table__muted mt-2 text-[0.78rem]">
                      Aplicada por {warning.moderatorName} em {formatDateTimeBR(warning.createdAt)}
                    </p>
                  </div>
                  <span className="forum-badge forum-badge--locked shrink-0">
                    <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" /> Advertência
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

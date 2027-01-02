"use client";

import { useActionState, useState } from "react";
import { saveForumProfileAction } from "@/app/(app)/inicio/forum/actions";
import { PendingSpinner } from "@/components/admin/admin-ui";
import { FORUM_BIO_MAX, FORUM_SIGNATURE_MAX } from "@/lib/forum";
import { ForumBbcode, FORUM_SIGNATURE_TAGS } from "@/lib/forum-bbcode";

interface ForumProfileFormProps {
  bio: string;
  signature: string;
}

/** Edição da biografia e assinatura exibidas no fórum. */
export function ForumProfileForm({ bio: initialBio, signature: initialSignature }: ForumProfileFormProps) {
  const [state, formAction, isPending] = useActionState(saveForumProfileAction, null);
  const [bio, setBio] = useState(initialBio);
  const [signature, setSignature] = useState(initialSignature);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const generalError = state && !state.ok && Object.keys(fieldErrors).length === 0 ? state.message : null;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div aria-live="polite" className="flex flex-col gap-2">
        {state?.ok ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{state.message ?? "Perfil do fórum salvo."}</span>
          </div>
        ) : null}
        {generalError ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{generalError}</span>
          </div>
        ) : null}
      </div>

      <div>
        <label htmlFor="forum-profile-bio" className="ct-label">
          Biografia
        </label>
        <textarea
          id="forum-profile-bio"
          name="bio"
          rows={4}
          maxLength={FORUM_BIO_MAX}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          className="ct-textarea"
          placeholder="Conte um pouco sobre você, seus cursos e interesses…"
          aria-invalid={fieldErrors.bio ? "true" : undefined}
          aria-describedby={fieldErrors.bio ? "forum-profile-bio-error" : "forum-profile-bio-help"}
        />
        {fieldErrors.bio ? (
          <p id="forum-profile-bio-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.bio}
          </p>
        ) : (
          <p id="forum-profile-bio-help" className="ct-help">
            Até {FORUM_BIO_MAX} caracteres. Exibida no seu perfil em Membros. Texto simples, sem HTML.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="forum-profile-signature" className="ct-label">
          Assinatura
        </label>
        <textarea
          id="forum-profile-signature"
          name="signature"
          rows={2}
          maxLength={FORUM_SIGNATURE_MAX}
          value={signature}
          onChange={(event) => setSignature(event.target.value)}
          className="ct-textarea !min-h-[70px]"
          placeholder="Ex.: Estudante de ADS · [url=https://github.com/seu-usuario]GitHub[/url]"
          aria-invalid={fieldErrors.signature ? "true" : undefined}
          aria-describedby={fieldErrors.signature ? "forum-profile-signature-error" : "forum-profile-signature-help"}
        />
        {fieldErrors.signature ? (
          <p id="forum-profile-signature-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.signature}
          </p>
        ) : (
          <p id="forum-profile-signature-help" className="ct-help">
            Até {FORUM_SIGNATURE_MAX} caracteres. Exibida abaixo das suas mensagens. BBCode permitido:{" "}
            <span className="font-code">b</span>, <span className="font-code">i</span>,{" "}
            <span className="font-code">u</span> e <span className="font-code">url</span> (links http/https).
          </p>
        )}
        {signature.trim() ? (
          <div className="forum-editor__preview mt-2 rounded-xl border border-[var(--border-subtle)]">
            <p className="forum-editor__preview-label">Pré-visualização da assinatura</p>
            <ForumBbcode source={signature} allowed={FORUM_SIGNATURE_TAGS} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
          {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
          {isPending ? "Salvando…" : "Salvar perfil do fórum"}
        </button>
        <span className="text-xs text-[var(--text-subtle)]">
          Nome, avatar e papel continuam vindo da sua conta da Conexão TI.
        </span>
      </div>
    </form>
  );
}

"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { updateAvatarAction } from "@/app/(app)/inicio/configuracoes/actions";

export interface AvatarOption {
  id: string;
  slug: string;
  image_url: string;
  is_default: boolean;
}

interface AvatarCardProps {
  avatars: AvatarOption[];
  currentAvatarId: string | null;
}

/** Card Avatar: grade com avatar padrão + 10 opções, seleção única com prévia. */
export function AvatarCard({ avatars, currentAvatarId }: AvatarCardProps) {
  const router = useRouter();
  const fallback = avatars.find((avatar) => avatar.is_default) ?? avatars[0] ?? null;
  const resolvedInitial = avatars.some((avatar) => avatar.id === currentAvatarId) ? currentAvatarId! : fallback?.id ?? "";

  const [baselineId, setBaselineId] = useState(resolvedInitial);
  const [selectedId, setSelectedId] = useState(resolvedInitial);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setBaselineId(resolvedInitial);
    setSelectedId(resolvedInitial);
  }, [resolvedInitial]);

  const selected = avatars.find((avatar) => avatar.id === selectedId) ?? fallback;
  const changed = selectedId !== "" && selectedId !== baselineId;

  function handleSave() {
    if (!changed) return;
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("avatar_id", selectedId);
      const result = await updateAvatarAction(null, formData);
      if (result.ok) {
        setBaselineId(selectedId);
        setMessage(result.message ?? "Avatar atualizado.");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <section className="ct-card ct-card-pad" aria-labelledby="avatar-card-title">
      <h2 id="avatar-card-title" className="font-title text-lg font-bold text-white">
        Avatar
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Escolha como você aparece na topbar e nos seus comentários. Você pode manter o avatar padrão.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[var(--brand-primary)]/60 bg-white/5 shadow-[0_0_24px_rgba(0,229,255,0.18)]">
          {selected ? (
            <Image src={selected.image_url} alt="" width={80} height={80} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0">
          <p className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">Prévia</p>
          <p className="mt-0.5 text-sm font-semibold text-[var(--text-main)]">
            {selected?.is_default ? "Avatar padrão" : "Avatar selecionado"}
          </p>
        </div>
      </div>

      <div
        className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5"
        role="radiogroup"
        aria-label="Opções de avatar"
      >
        {avatars.map((avatar, index) => {
          const isSelected = avatar.id === selectedId;
          const label = avatar.is_default ? "Avatar padrão" : `Avatar ${index}`;
          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={label}
              title={label}
              onClick={() => {
                setSelectedId(avatar.id);
                setMessage(null);
                setError(null);
              }}
              className={`relative overflow-hidden rounded-2xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] ${
                isSelected
                  ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/70 ring-offset-2 ring-offset-[var(--bg-card)]"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-active)]"
              }`}
            >
              <Image
                src={avatar.image_url}
                alt=""
                width={160}
                height={160}
                className="aspect-square w-full object-cover"
                sizes="(max-width: 640px) 28vw, 140px"
              />
              {isSelected ? (
                <span
                  className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[0.65rem] text-[#04121a]"
                  aria-hidden="true"
                >
                  <i className="bi bi-check-lg" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-4 flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-cta-primary btn-sm"
          onClick={handleSave}
          disabled={!changed || isPending}
          aria-busy={isPending}
        >
          {isPending ? (
            <span
              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
          ) : (
            <i className="bi bi-check2" aria-hidden="true" />
          )}
          {isPending ? "Salvando…" : "Salvar avatar"}
        </button>
        {!changed ? (
          <span className="text-xs text-[var(--text-subtle)]">Selecione outro avatar para habilitar o salvamento.</span>
        ) : null}
      </div>
    </section>
  );
}

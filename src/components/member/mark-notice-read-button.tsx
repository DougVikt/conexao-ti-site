"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markNoticeReadAction } from "@/app/(app)/inicio/avisos/actions";

interface MarkNoticeReadButtonProps {
  noticeId: string;
  label?: string;
  className?: string;
}

/** Botão "Marcar como lido" reutilizável (home logada e central de avisos). */
export function MarkNoticeReadButton({
  noticeId,
  label = "Marcar como lido",
  className = "btn-ghost btn-sm",
}: MarkNoticeReadButtonProps) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (done) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold text-emerald-300">
        <i className="bi bi-check2-circle" aria-hidden="true" />
        Lido
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        className={className}
        disabled={isPending}
        aria-busy={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await markNoticeReadAction(noticeId);
            if (result.ok) {
              setDone(true);
              router.refresh();
            } else {
              setError(result.message);
            }
          });
        }}
      >
        <i className={`bi ${isPending ? "bi-hourglass-split" : "bi-check2"}`} aria-hidden="true" />
        {isPending ? "Marcando…" : label}
      </button>
      {error ? (
        <span role="alert" className="text-xs text-red-300">
          {error}
        </span>
      ) : null}
    </span>
  );
}

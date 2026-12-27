"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LibraryItemData } from "@/lib/data/public";
import { formatBytes } from "@/lib/format";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function fileIcon(mimeType: string | null): string {
  if (!mimeType) return "bi-file-earmark";
  if (mimeType.includes("pdf")) return "bi-file-earmark-pdf";
  if (mimeType.startsWith("image/")) return "bi-file-earmark-image";
  if (mimeType.includes("word") || mimeType.includes("document")) return "bi-file-earmark-word";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "bi-file-earmark-slides";
  if (mimeType.includes("zip") || mimeType.includes("compressed")) return "bi-file-earmark-zip";
  if (mimeType.startsWith("text/")) return "bi-file-earmark-text";
  return "bi-file-earmark";
}

interface LibraryViewProps {
  items: LibraryItemData[];
  /** "public": vitrine (download só logado). "member": lista arquivos + baixar. */
  mode: "public" | "member";
  initialError?: string | null;
}

export function LibraryView({ items, mode, initialError = null }: LibraryViewProps) {
  const [query, setQuery] = useState("");
  const [activeSlug, setActiveSlug] = useState<string>("todos");
  const isMember = mode === "member";

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return items.filter((item) => {
      if (activeSlug !== "todos" && item.slug !== activeSlug) return false;
      if (!q) return true;
      const fileNames = (item.files ?? []).map((file) => `${file.title} ${file.original_name}`).join(" ");
      return normalize([item.title, item.description ?? "", fileNames].join(" ")).includes(q);
    });
  }, [items, activeSlug, query]);

  const totalFiles = useMemo(
    () => items.reduce((count, item) => count + (item.files?.length ?? 0), 0),
    [items],
  );

  const hasFilters = query.trim().length > 0 || activeSlug !== "todos";

  function clearFilters() {
    setQuery("");
    setActiveSlug("todos");
  }

  return (
    <div className="flex flex-col gap-5">
      {initialError ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{initialError}</span>
        </div>
      ) : null}

      {!isMember ? (
        <div className="ct-alert ct-alert-info flex items-start gap-3" role="note">
          <i className="bi bi-info-circle mt-0.5 shrink-0" aria-hidden="true" />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <span>
              A vitrine é aberta a todos. Para baixar os arquivos, entre com uma conta ativa de membro.
            </span>
            <Link href="/login?next=/inicio/biblioteca" className="btn-cta-primary btn-sm shrink-0">
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
              Entrar para baixar
            </Link>
          </div>
        </div>
      ) : null}

      <section className="ct-card ct-card-pad flex flex-col gap-4" aria-label="Busca e filtros da biblioteca">
        <div className="quick-search-wrapper">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            className="quick-search-input"
            placeholder="Buscar material, matéria ou arquivo…"
            aria-label="Buscar na biblioteca"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por item">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={activeSlug === "todos"}
            onClick={() => setActiveSlug("todos")}
          >
            <i className="bi bi-grid" aria-hidden="true" />
            Todos ({items.length})
          </button>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="filter-chip"
              aria-pressed={activeSlug === item.slug}
              onClick={() => setActiveSlug(item.slug)}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
          <p aria-live="polite">
            {filtered.length === 1 ? "1 item encontrado" : `${filtered.length} itens encontrados`}
            {isMember ? ` · ${totalFiles} ${totalFiles === 1 ? "arquivo" : "arquivos"} disponíveis` : ""}
          </p>
          {hasFilters ? (
            <button type="button" className="btn-ghost btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle" aria-hidden="true" />
              Limpar filtros
            </button>
          ) : null}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="ct-card ct-card-pad text-center">
          <i className="bi bi-journal-bookmark text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            {items.length === 0
              ? "Nenhum material cadastrado na biblioteca ainda."
              : "Nenhum material encontrado para os filtros selecionados."}
          </p>
          {hasFilters ? (
            <button type="button" className="btn-cta-secondary btn-sm mt-4" onClick={clearFilters}>
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((item) => {
            const files = item.files ?? [];
            return (
              <article key={item.id} className="ct-card ct-card-pad flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-400/10 text-xl text-[#a5b4fc]">
                    <i className="bi bi-journal-bookmark" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-title text-lg font-bold leading-snug text-white">{item.title}</h2>
                    {item.description ? (
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{item.description}</p>
                    ) : null}
                  </div>
                </div>

                {isMember ? (
                  files.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--border-subtle)] px-3 py-3 text-sm text-[var(--text-subtle)]">
                      Nenhum arquivo disponível neste item ainda.
                    </p>
                  ) : (
                    <ul className="mt-1 flex flex-col divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-white/[0.02]">
                      {files.map((file) => (
                        <li key={file.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                          <i
                            className={`bi ${fileIcon(file.mime_type)} shrink-0 text-lg text-[var(--brand-primary)]`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[var(--text-main)]">{file.title}</p>
                            <p className="truncate font-code text-[0.68rem] text-[var(--text-subtle)]">
                              {file.original_name}
                              {file.size_bytes ? ` · ${formatBytes(file.size_bytes)}` : ""}
                            </p>
                          </div>
                          <a
                            href={`/api/biblioteca/arquivos/${file.id}/download`}
                            className="btn-cta-primary btn-sm shrink-0"
                            rel="noopener"
                          >
                            <i className="bi bi-download" aria-hidden="true" />
                            Baixar
                          </a>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3 py-2.5">
                    <span className="text-xs text-[var(--text-muted)]">
                      <i className="bi bi-lock" aria-hidden="true" /> Download exclusivo para membros ativos
                    </span>
                    <Link href="/login?next=/inicio/biblioteca" className="btn-ghost btn-sm">
                      <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                      Entrar
                    </Link>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

import type { ReactNode } from "react";

/** Cabeçalho padrão das telas administrativas. */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> {eyebrow}
        </p>
        <h1 className="page-title mt-2">{title}</h1>
        {description ? <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Estado vazio compacto para tabelas e listas do painel. */
export function AdminEmptyState({
  icon = "bi-inbox",
  title,
  description,
  action,
}: {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ct-card ct-card-pad text-center">
      <i className={`bi ${icon} text-3xl text-[var(--text-subtle)]`} aria-hidden="true" />
      <p className="mt-3 font-title text-base font-bold text-white">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-lg text-sm text-[var(--text-muted)]">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** Aba em link (estado na query string) para listas administrativas. */
export function AdminFilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className="ct-tab"
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : "false"}
      style={
        active
          ? { background: "rgba(0, 229, 255, 0.14)", color: "var(--brand-primary)", boxShadow: "inset 0 0 0 1px rgba(0, 229, 255, 0.3)" }
          : undefined
      }
    >
      {children}
    </a>
  );
}

/** Spinner inline para botões em estado pending. */
export function PendingSpinner() {
  return (
    <span
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
  );
}

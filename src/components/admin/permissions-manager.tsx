"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent, type MouseEvent } from "react";
import { saveAdminPermissionsAction } from "@/app/(app)/admin/permissoes/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import {
  ADMIN_ACTIONS,
  ADMIN_ACTION_LABELS,
  ADMIN_MODULES,
  MODULE_GROUPS,
  MODULES,
  enabledModuleCount,
  type AdminAction,
  type PermissionsMap,
} from "@/lib/auth/permissions";
import { formatDateTimeBR } from "@/lib/format";
import { withQuery } from "@/lib/url";
import type { AdminModule, ProfileStatus } from "@/types/database";

type AdminModuleKey = AdminModule;

export interface PermissionAdminListItem {
  id: string;
  fullName: string;
  status: ProfileStatus;
  enabledModules: number;
}

export interface PermissionHistoryChange {
  field: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface PermissionHistoryItem {
  id: string;
  createdAt: string;
  actorName: string;
  actionLabel: string;
  changes: PermissionHistoryChange[];
}

interface PermissionsManagerProps {
  admins: PermissionAdminListItem[];
  hasAnyAdmins: boolean;
  q: string;
  selectedAdminId: string | null;
  selectedAdminName: string | null;
  selectedAdminStatus: ProfileStatus | null;
  initialPermissions: PermissionsMap;
  initialHistory: PermissionHistoryItem[];
}

const STATUS_PILL: Record<ProfileStatus, string> = {
  ativo: "pill pill-success",
  pendente: "pill pill-warn",
  inativo: "pill pill-danger",
};

const STATUS_LABELS: Record<ProfileStatus, string> = {
  ativo: "Ativo",
  pendente: "Pendente",
  inativo: "Inativo",
};

function isDirtyMap(current: PermissionsMap, baseline: PermissionsMap): boolean {
  for (const moduleKey of ADMIN_MODULES) {
    for (const action of ADMIN_ACTIONS) {
      if (current[moduleKey][action] !== baseline[moduleKey][action]) return true;
    }
  }
  return false;
}

export function PermissionsManager({
  admins,
  hasAnyAdmins,
  q,
  selectedAdminId,
  selectedAdminName,
  selectedAdminStatus,
  initialPermissions,
  initialHistory,
}: PermissionsManagerProps) {
  const router = useRouter();
  const [permissions, setPermissions] = useState<PermissionsMap>(initialPermissions);
  const [baseline, setBaseline] = useState<PermissionsMap>(initialPermissions);
  const [history, setHistory] = useState<PermissionHistoryItem[]>(initialHistory);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setPermissions(initialPermissions);
    setBaseline(initialPermissions);
    setPendingHref(null);
    setPendingLabel(null);
    setError(null);
  }, [initialPermissions, selectedAdminId]);

  useEffect(() => {
    setHistory(initialHistory);
  }, [initialHistory]);

  const dirty = isDirtyMap(permissions, baseline);

  function resetFeedback() {
    setMessage(null);
    setError(null);
  }

  function guardNavigation(event: MouseEvent<HTMLAnchorElement>, href: string, label: string) {
    if (!dirty) return;
    event.preventDefault();
    resetFeedback();
    setPendingHref(href);
    setPendingLabel(label);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rawQ = data.get("q");
    const nextQ = typeof rawQ === "string" ? rawQ.trim() : "";
    const href = withQuery("/admin/permissoes", { q: nextQ || null });
    if (dirty) {
      resetFeedback();
      setPendingHref(href);
      setPendingLabel(nextQ ? `busca por “${nextQ}”` : "limpar a busca");
      return;
    }
    window.location.assign(href);
  }

  function setCell(moduleKey: AdminModuleKey, action: AdminAction, value: boolean) {
    resetFeedback();
    setPermissions((current) => ({
      ...current,
      [moduleKey]: { ...current[moduleKey], [action]: value },
    }));
  }

  function setRow(moduleKey: AdminModuleKey, value: boolean) {
    resetFeedback();
    setPermissions((current) => ({
      ...current,
      [moduleKey]: { create: value, update: value, delete: value },
    }));
  }

  function setAll(value: boolean) {
    resetFeedback();
    setPermissions((current) => {
      const next = { ...current };
      for (const moduleKey of ADMIN_MODULES) {
        next[moduleKey] = { create: value, update: value, delete: value };
      }
      return next;
    });
  }

  function discardChanges(navigateTo?: string | null) {
    resetFeedback();
    setPermissions(baseline);
    setPendingHref(null);
    setPendingLabel(null);
    if (navigateTo) window.location.assign(navigateTo);
  }

  function savePermissions(targetHref?: string | null) {
    if (!selectedAdminId) return;
    resetFeedback();
    startTransition(async () => {
      const result = await saveAdminPermissionsAction({
        admin_id: selectedAdminId,
        permissions,
      });
      if (result.ok) {
        setBaseline(permissions);
        setMessage(result.message ?? "Permissões salvas.");
        setPendingHref(null);
        setPendingLabel(null);
        router.refresh();
        if (targetHref) window.location.assign(targetHref);
      } else {
        setError(result.message);
      }
    });
  }

  function toggleAllRowLabel(moduleKey: AdminModuleKey) {
    const cell = permissions[moduleKey];
    const allMarked = cell.create && cell.update && cell.delete;
    return allMarked;
  }

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && !pendingHref ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
        {/* Coluna esquerda: busca + lista de admins */}
        <aside className="ct-card ct-card-pad flex flex-col gap-3" aria-label="Administradores padrão">
          <div>
            <h2 className="font-title text-base font-bold text-white">Administradores</h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Todos os admins padrão (pendentes, ativos e inativos).
            </p>
          </div>

          <form method="get" action="/admin/permissoes" onSubmit={handleSearchSubmit} className="flex items-center gap-1.5" role="search">
            <label htmlFor="perm-search" className="sr-only">
              Buscar administrador por nome
            </label>
            <input
              id="perm-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Buscar por nome"
              maxLength={100}
              className="ct-input min-w-0 flex-1"
              autoComplete="off"
            />
            <button type="submit" className="btn-cta-secondary btn-sm shrink-0" aria-label="Buscar administrador">
              <i className="bi bi-search" aria-hidden="true" />
            </button>
          </form>

          {q ? (
            <p className="flex items-center justify-between gap-2 text-xs text-[var(--text-subtle)]">
              <span>
                Busca: <span className="text-[var(--text-main)]">{q}</span>
              </span>
              <a
                href="/admin/permissoes"
                className="text-[var(--brand-primary)] hover:underline"
                onClick={(event) => guardNavigation(event, "/admin/permissoes", "limpar a busca")}
              >
                Limpar busca
              </a>
            </p>
          ) : null}

          {admins.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-3 py-5 text-center">
              <i className="bi bi-person-gear text-2xl text-[var(--text-subtle)]" aria-hidden="true" />
              {hasAnyAdmins ? (
                <>
                  <p className="mt-2 text-sm font-semibold text-white">Nenhum admin encontrado</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">Tente outro nome ou limpe a busca.</p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm font-semibold text-white">Nenhum admin cadastrado</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Gere uma chave de admin para permitir que um usuário se torne administrador.
                  </p>
                  <Link href="/admin/chaves" className="btn-cta-primary btn-sm mt-3">
                    <i className="bi bi-key" aria-hidden="true" /> Ir para Chaves
                  </Link>
                </>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {admins.map((admin) => {
                const selected = admin.id === selectedAdminId;
                const href = withQuery("/admin/permissoes", { admin: admin.id, q: q || null });
                return (
                  <li key={admin.id}>
                    <a
                      href={href}
                      onClick={(event) => guardNavigation(event, href, admin.fullName)}
                      aria-current={selected ? "page" : undefined}
                      className={`flex flex-col gap-1 rounded-xl border px-3 py-2 transition-colors ${
                        selected
                          ? "border-[var(--border-active)] bg-[rgba(0,229,255,0.08)]"
                          : "border-[var(--border-subtle)] bg-white/[0.02] hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className={`text-sm font-semibold ${selected ? "text-white" : "text-[var(--text-main)]"}`}>
                        {admin.fullName}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className={STATUS_PILL[admin.status]}>{STATUS_LABELS[admin.status]}</span>
                        <span className="text-[0.7rem] text-[var(--text-subtle)]">
                          {admin.enabledModules === 0
                            ? "Nenhum módulo"
                            : admin.enabledModules === 1
                              ? "1 módulo"
                              : `${admin.enabledModules} módulos`}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Coluna direita: matriz + histórico */}
        <section className="flex min-w-0 flex-col gap-4">
          {!selectedAdminId || !selectedAdminName ? (
            <AdminEmptyState
              icon="bi-shield-lock"
              title="Selecione um administrador"
              description="Escolha um administrador na lista ao lado para editar as permissões granulares."
            />
          ) : (
            <>
              <div className="ct-card ct-card-pad flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words font-title text-lg font-bold text-white">
                      {selectedAdminName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {selectedAdminStatus ? (
                        <span className={STATUS_PILL[selectedAdminStatus]}>{STATUS_LABELS[selectedAdminStatus]}</span>
                      ) : null}
                      <span className="text-xs text-[var(--text-subtle)]">
                        {enabledModuleCount(permissions)} de {ADMIN_MODULES.length} módulos com alguma ação
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => setAll(true)}
                      disabled={isPending || Boolean(pendingHref)}
                    >
                      <i className="bi bi-check2-all" aria-hidden="true" /> Marcar todas
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => setAll(false)}
                      disabled={isPending || Boolean(pendingHref)}
                    >
                      <i className="bi bi-x-lg" aria-hidden="true" /> Limpar todas
                    </button>
                  </div>
                </div>

                {selectedAdminStatus && selectedAdminStatus !== "ativo" ? (
                  <div className="ct-alert ct-alert-warn flex items-start gap-2" role="note">
                    <i className="bi bi-info-circle mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      Este administrador está {selectedAdminStatus === "pendente" ? "pendente de aprovação" : "inativo"}.
                      As permissões podem ser pré-configuradas agora, mas só passam a valer quando a conta estiver ativa.
                    </span>
                  </div>
                ) : null}

                <div className="ct-alert ct-alert-info flex items-start gap-2" role="note">
                  <i className="bi bi-info-circle mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Para o admin ver um módulo, precisa de ao menos uma ação marcada — não existe permissão só de
                    leitura.
                  </span>
                </div>

                {pendingHref ? (
                  <div className="ct-alert ct-alert-warn flex flex-col gap-2.5" role="alert">
                    <p className="text-sm text-white">
                      <i className="bi bi-exclamation-triangle" aria-hidden="true" /> Você tem alterações não salvas.
                      Salvar ou descartar antes de {pendingLabel ? `ir para ${pendingLabel}` : "trocar de administrador"}
                      ?
                    </p>
                    {error ? (
                      <p className="text-xs text-red-300" role="alert">
                        {error}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className="btn-cta-primary btn-sm"
                        onClick={() => savePermissions(pendingHref)}
                        disabled={isPending}
                        aria-busy={isPending}
                      >
                        {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                        {isPending ? "Salvando…" : "Salvar alterações"}
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => discardChanges(pendingHref)}
                        disabled={isPending}
                      >
                        <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Descartar alterações
                      </button>
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => {
                          setPendingHref(null);
                          setPendingLabel(null);
                          setError(null);
                        }}
                        disabled={isPending}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="ct-table-wrap">
                  <table className="ct-table">
                    <caption className="sr-only">
                      Matriz de permissões por módulo e ação para {selectedAdminName}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Módulo</th>
                        {ADMIN_ACTIONS.map((action) => (
                          <th key={action} scope="col" className="text-center">
                            {ADMIN_ACTION_LABELS[action]}
                          </th>
                        ))}
                        <th scope="col">Linha</th>
                      </tr>
                    </thead>
                    {MODULE_GROUPS.map((group) => (
                      <tbody key={group.key}>
                        <tr>
                          <th
                            scope="colgroup"
                            colSpan={5}
                            className="bg-white/[0.04] text-left font-code text-[0.68rem] uppercase tracking-wider text-[var(--brand-primary)]"
                          >
                            {group.label}
                          </th>
                        </tr>
                        {group.modules.map((moduleKey) => {
                          const definition = MODULES[moduleKey];
                          const cell = permissions[moduleKey];
                          const allMarked = toggleAllRowLabel(moduleKey);
                          return (
                            <tr key={moduleKey}>
                              <th scope="row" className="text-left align-middle font-normal">
                                <div className="flex items-start gap-2">
                                  <i
                                    className={`bi ${definition.icon} mt-0.5 text-[var(--brand-primary)]`}
                                    aria-hidden="true"
                                  />
                                  <div>
                                    <p className="text-sm font-semibold text-white">{definition.label}</p>
                                    <p className="text-[0.7rem] text-[var(--text-subtle)]">{definition.description}</p>
                                  </div>
                                </div>
                              </th>
                              {ADMIN_ACTIONS.map((action) => (
                                <td key={action} className="text-center align-middle">
                                  <label className="inline-flex cursor-pointer items-center justify-center">
                                    <input
                                      type="checkbox"
                                      checked={cell[action]}
                                      onChange={(event) => setCell(moduleKey, action, event.target.checked)}
                                      aria-label={`${definition.label} — ${ADMIN_ACTION_LABELS[action]}`}
                                      className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                                      disabled={isPending}
                                    />
                                  </label>
                                </td>
                              ))}
                              <td className="align-middle">
                                <div className="flex flex-wrap items-center gap-1">
                                  <button
                                    type="button"
                                    className="btn-ghost btn-sm !px-2 !py-1 text-[0.7rem]"
                                    onClick={() => setRow(moduleKey, true)}
                                    disabled={isPending || allMarked}
                                    aria-label={`Marcar tudo em ${definition.label}`}
                                    title={`Marcar tudo em ${definition.label}`}
                                  >
                                    marcar tudo
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-ghost btn-sm !px-2 !py-1 text-[0.7rem]"
                                    onClick={() => setRow(moduleKey, false)}
                                    disabled={isPending || (!cell.create && !cell.update && !cell.delete)}
                                    aria-label={`Limpar ${definition.label}`}
                                    title={`Limpar ${definition.label}`}
                                  >
                                    limpar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    ))}
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-xs text-[var(--text-subtle)]" role="status">
                    {dirty ? "Alterações pendentes — salve para aplicar." : "Nenhuma alteração pendente."}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => discardChanges()}
                      disabled={!dirty || isPending || Boolean(pendingHref)}
                    >
                      <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Descartar
                    </button>
                    <button
                      type="button"
                      className="btn-cta-primary btn-sm"
                      onClick={() => savePermissions()}
                      disabled={!dirty || isPending || Boolean(pendingHref)}
                      aria-busy={isPending}
                    >
                      {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                      {isPending ? "Salvando…" : "Salvar permissões"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="ct-card ct-card-pad flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-title text-base font-bold text-white">Histórico recente</h3>
                  <Link
                    href={`/admin/auditoria?entidade=admin_permissions&entidadeId=${selectedAdminId}`}
                    className="btn-ghost btn-sm"
                  >
                    <i className="bi bi-clock-history" aria-hidden="true" /> Ver histórico completo
                  </Link>
                </div>
                {history.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">
                    Nenhuma alteração de permissão registrada para este administrador.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-[var(--border-subtle)]">
                    {history.map((item) => (
                      <li key={item.id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-code text-xs text-[var(--text-muted)]">
                            {formatDateTimeBR(item.createdAt)}
                          </span>
                          <span className="text-xs text-white">{item.actorName}</span>
                          <span className="pill pill-info">{item.actionLabel}</span>
                        </div>
                        {item.changes.length > 0 ? (
                          <ul className="flex flex-col gap-0.5">
                            {item.changes.slice(0, 3).map((change) => (
                              <li key={change.field} className="break-all font-code text-[0.7rem] text-[var(--text-muted)]">
                                {change.field}: {change.oldValue ?? "—"} → {change.newValue ?? "—"}
                              </li>
                            ))}
                            {item.changes.length > 3 ? (
                              <li className="text-[0.7rem] text-[var(--text-subtle)]">
                                … e mais {item.changes.length - 3} alteração(ões)
                              </li>
                            ) : null}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

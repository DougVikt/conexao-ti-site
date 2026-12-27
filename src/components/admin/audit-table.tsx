"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { AdminEmptyState } from "@/components/admin/admin-ui";
import { formatDateTimeBR } from "@/lib/format";

export interface AuditChangeRow {
  field: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface AuditContextLink {
  href: string;
  label: string;
  icon: string;
}

export interface AuditRow {
  id: string;
  actorId: string | null;
  actorName: string;
  actorTypeLabel: string | null;
  action: string;
  actionLabel: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  changes: AuditChangeRow[];
  summary: string[];
  summaryHasMore: boolean;
  contextLinks: AuditContextLink[];
}

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

function AuditValueCell({
  value,
  copyKey,
  copiedKey,
  onCopy,
}: {
  value: string | null;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (value === null) return <span className="text-[var(--text-subtle)]">—</span>;
  if (value.length === 0) return <span className="text-[var(--text-subtle)]">(vazio)</span>;
  const isLong = value.length > 80 || value.includes("\n");
  const preview = isLong ? `${value.slice(0, 80)}…` : value;
  const copied = copiedKey === copyKey;
  return (
    <div className="flex flex-col gap-1">
      <span className="whitespace-pre-wrap break-all font-code text-[0.72rem] text-[var(--text-main)]">
        {isLong && !expanded ? preview : value}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        {isLong ? (
          <button
            type="button"
            className="btn-ghost btn-sm !px-1.5 !py-0.5 text-[0.68rem]"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
          >
            <i className={`bi ${expanded ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
            {expanded ? "Recolher" : "Expandir"}
          </button>
        ) : null}
        <button
          type="button"
          className="btn-ghost btn-sm !px-1.5 !py-0.5 text-[0.68rem]"
          onClick={() => onCopy(copyKey, value)}
          aria-label="Copiar valor"
        >
          <i className={`bi ${copied ? "bi-check2" : "bi-clipboard"}`} aria-hidden="true" />
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Área de transferência indisponível: o valor continua visível.
    }
  }

  function toggleDetails(id: string) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (rows.length === 0) {
    return (
      <AdminEmptyState
        icon="bi-clock-history"
        title="Nenhum registro para os filtros"
        description="Ajuste os filtros ou limpe a busca para ver todos os registros de auditoria."
      />
    );
  }

  return (
    <div className="ct-table-wrap">
      <table className="ct-table">
        <thead>
          <tr>
            <th>Data/hora</th>
            <th>Ator</th>
            <th>Ação</th>
            <th>Entidade</th>
            <th>Resumo</th>
            <th>Detalhes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const open = expandedIds.has(row.id);
            const detailsId = `audit-details-${row.id}`;
            return (
              <Fragment key={row.id}>
                <tr>
                  <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                    {formatDateTimeBR(row.createdAt)}
                  </td>
                  <td className="min-w-[150px]">
                    <p className="text-sm text-white">{row.actorName}</p>
                    {row.actorTypeLabel ? (
                      <p className="text-[0.7rem] text-[var(--text-subtle)]">{row.actorTypeLabel}</p>
                    ) : null}
                  </td>
                  <td className="min-w-[170px]">
                    <p className="text-sm text-white">{row.actionLabel}</p>
                    {row.actionLabel !== row.action ? (
                      <p className="font-code text-[0.68rem] text-[var(--text-subtle)]">{row.action}</p>
                    ) : null}
                  </td>
                  <td className="min-w-[170px]">
                    <p className="font-code text-xs text-[var(--text-main)]">{row.entity}</p>
                    {row.entityId ? (
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="font-code text-[0.68rem] text-[var(--text-subtle)]" title={row.entityId}>
                          {shortId(row.entityId)}
                        </span>
                        <button
                          type="button"
                          className="btn-ghost btn-sm !px-1.5 !py-0.5 text-[0.68rem]"
                          onClick={() => copyText(`entity:${row.id}`, row.entityId ?? "")}
                          aria-label="Copiar ID da entidade"
                        >
                          <i
                            className={`bi ${copiedKey === `entity:${row.id}` ? "bi-check2" : "bi-clipboard"}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    ) : (
                      <p className="text-[0.68rem] text-[var(--text-subtle)]">—</p>
                    )}
                  </td>
                  <td className="min-w-[220px]">
                    {row.summary.length === 0 ? (
                      <span className="text-xs text-[var(--text-subtle)]">—</span>
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        {row.summary.map((line, index) => (
                          <p
                            key={`${row.id}-summary-${index}`}
                            className="break-all font-code text-[0.7rem] text-[var(--text-muted)]"
                          >
                            {line}
                          </p>
                        ))}
                        {row.summaryHasMore ? (
                          <span className="text-[0.7rem] text-[var(--text-subtle)]" aria-label="Há mais alterações">
                            …
                          </span>
                        ) : null}
                      </div>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => toggleDetails(row.id)}
                      aria-expanded={open}
                      aria-controls={detailsId}
                    >
                      <i className={`bi ${open ? "bi-chevron-up" : "bi-list-ul"}`} aria-hidden="true" />
                      Detalhes
                    </button>
                  </td>
                </tr>

                {open ? (
                  <tr id={detailsId}>
                    <td colSpan={6} className="bg-white/[0.02]">
                      <div className="flex flex-col gap-3">
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                              ID do log
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="break-all font-code text-[0.72rem] text-[var(--text-main)]">
                                {row.id}
                              </span>
                              <button
                                type="button"
                                className="btn-ghost btn-sm !px-1.5 !py-0.5 text-[0.68rem]"
                                onClick={() => copyText(`log:${row.id}`, row.id)}
                                aria-label="Copiar ID do log"
                              >
                                <i
                                  className={`bi ${copiedKey === `log:${row.id}` ? "bi-check2" : "bi-clipboard"}`}
                                  aria-hidden="true"
                                />
                                {copiedKey === `log:${row.id}` ? "Copiado" : "Copiar"}
                              </button>
                            </div>
                          </div>
                          <div>
                            <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                              Ação
                            </p>
                            <p className="mt-1 text-xs text-white">{row.actionLabel}</p>
                            <p className="font-code text-[0.7rem] text-[var(--text-muted)]">{row.action}</p>
                          </div>
                          <div>
                            <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                              Entidade
                            </p>
                            <p className="mt-1 font-code text-xs text-white">{row.entity}</p>
                            {row.entityId ? (
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span className="break-all font-code text-[0.7rem] text-[var(--text-muted)]">
                                  {row.entityId}
                                </span>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm !px-1.5 !py-0.5 text-[0.68rem]"
                                  onClick={() => copyText(`detail-entity:${row.id}`, row.entityId ?? "")}
                                  aria-label="Copiar ID da entidade"
                                >
                                  <i
                                    className={`bi ${copiedKey === `detail-entity:${row.id}` ? "bi-check2" : "bi-clipboard"}`}
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            ) : (
                              <p className="mt-0.5 text-xs text-[var(--text-subtle)]">—</p>
                            )}
                          </div>
                          <div>
                            <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                              Ator
                            </p>
                            <p className="mt-1 text-xs text-white">
                              {row.actorName}
                              {row.actorTypeLabel ? (
                                <span className="text-[var(--text-muted)]"> · {row.actorTypeLabel}</span>
                              ) : null}
                            </p>
                            {row.actorId ? (
                              <p className="break-all font-code text-[0.68rem] text-[var(--text-subtle)]">
                                {row.actorId}
                              </p>
                            ) : null}
                          </div>
                          <div className="md:col-span-2">
                            <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                              Data/hora
                            </p>
                            <p className="mt-1 text-xs text-white">
                              {formatDateTimeBR(row.createdAt)}{" "}
                              <span className="text-[var(--text-muted)]">
                                (Horário de Brasília — America/Sao_Paulo, UTC-03:00)
                              </span>
                            </p>
                            <p className="break-all font-code text-[0.68rem] text-[var(--text-subtle)]">
                              {row.createdAt}
                            </p>
                          </div>
                        </div>

                        {row.contextLinks.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                            {row.contextLinks.map((link) => (
                              <Link key={`${link.href}-${link.label}`} href={link.href} className="btn-ghost btn-sm">
                                <i className={`bi ${link.icon}`} aria-hidden="true" /> {link.label}
                              </Link>
                            ))}
                          </div>
                        ) : null}

                        <div>
                          <p className="mb-2 font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                            Alterações
                          </p>
                          {row.changes.length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)]">
                              Nenhuma alteração detalhada registrada para este log.
                            </p>
                          ) : (
                            <div className="ct-table-wrap">
                              <table className="ct-table !text-xs">
                                <thead>
                                  <tr>
                                    <th>Campo</th>
                                    <th>Valor anterior</th>
                                    <th>Valor novo</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {row.changes.map((change, index) => (
                                    <tr key={`${row.id}-${change.field}-${index}`}>
                                      <td className="whitespace-nowrap font-code text-[0.72rem] text-white">
                                        {change.field}
                                      </td>
                                      <td className="min-w-[180px]">
                                        <AuditValueCell
                                          value={change.oldValue}
                                          copyKey={`old:${row.id}:${index}`}
                                          copiedKey={copiedKey}
                                          onCopy={copyText}
                                        />
                                      </td>
                                      <td className="min-w-[180px]">
                                        <AuditValueCell
                                          value={change.newValue}
                                          copyKey={`new:${row.id}:${index}`}
                                          copiedKey={copiedKey}
                                          onCopy={copyText}
                                        />
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

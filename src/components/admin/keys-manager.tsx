"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useActionState, useEffect, useState, useTransition } from "react";
import {
  createAccessKeyAction,
  revokeAccessKeyAction,
  type CreatedAccessKeyData,
} from "@/app/(app)/admin/chaves/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatAccessKey } from "@/lib/auth/access-key";
import { formatDateTimeBR } from "@/lib/format";
import type { ActionResult } from "@/lib/action-result";

export type AccessKeyStatus = "ativa" | "expirada" | "esgotada" | "revogada";

export interface KeyRedemptionRow {
  profileId: string;
  profileName: string;
  email: string | null;
  groupName: string | null;
  redeemedAt: string;
}

export interface AdminAccessKeyRow {
  id: string;
  codePrefix: string;
  type: "grupo" | "admin";
  groupName: string | null;
  uses: number;
  maxUses: number | null;
  expiresAt: string;
  status: AccessKeyStatus;
  createdByName: string | null;
  createdAt: string;
  redemptions: KeyRedemptionRow[];
}

export interface KeyGroupOption {
  id: string;
  name: string;
}

interface KeysManagerProps {
  keys: AdminAccessKeyRow[];
  groups: KeyGroupOption[];
}

const STATUS_PILL: Record<AccessKeyStatus, string> = {
  ativa: "pill pill-success",
  expirada: "pill pill-warn",
  esgotada: "pill pill-warn",
  revogada: "pill pill-danger",
};

const STATUS_LABELS: Record<AccessKeyStatus, string> = {
  ativa: "Ativa",
  expirada: "Expirada",
  esgotada: "Esgotada",
  revogada: "Revogada",
};

export function KeysManager({ keys, groups }: KeysManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(keys);
  const [keyType, setKeyType] = useState<"grupo" | "admin">("grupo");
  const [createState, formAction, createPending] = useActionState<
    ActionResult<CreatedAccessKeyData> | null,
    FormData
  >(createAccessKeyAction, null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [expandedKeyId, setExpandedKeyId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(keys);
  }, [keys]);

  useEffect(() => {
    if (createState?.ok) {
      setMessage(createState.message ?? "Chave gerada.");
      setError(null);
      setCopiedCode(false);
      router.refresh();
    }
  }, [createState, router]);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(formatAccessKey(code));
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Sem clipboard: o código continua visível para copiar manualmente.
    }
  }

  function toggleRevoke(id: string) {
    setMessage(null);
    setError(null);
    setPanelError(null);
    setConfirmRevokeId((current) => (current === id ? null : id));
  }

  function confirmRevoke(id: string) {
    setMessage(null);
    setError(null);
    setPanelError(null);
    setRevokingId(id);
    startTransition(async () => {
      const result = await revokeAccessKeyAction(id);
      setRevokingId(null);
      if (result.ok) {
        setItems((current) =>
          current.map((item) => (item.id === id ? { ...item, status: "revogada" as const } : item)),
        );
        setConfirmRevokeId(null);
        setMessage(result.message ?? "Chave revogada.");
        router.refresh();
      } else {
        setError(result.message);
        setPanelError(result.message);
      }
    });
  }

  const createError = createState && !createState.ok ? createState.message : null;
  const createFieldErrors = createState && !createState.ok ? createState.fieldErrors ?? {} : {};
  const generatedCode = createState?.ok ? createState.data?.code ?? null : null;
  const generatedType = createState?.ok ? createState.data?.type : null;

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && !confirmRevokeId ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <section className="ct-card ct-card-pad" aria-labelledby="access-key-form-title">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="access-key-form-title" className="font-title text-base font-bold text-white">
              Gerar chave
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Chaves de grupo vinculam o usuário a um grupo; chaves de admin promovem o usuário a administrador
              pendente de aprovação (uso único).
            </p>
          </div>
          <Link href="/admin/auditoria?entidade=access_keys" className="btn-ghost btn-sm">
            <i className="bi bi-clock-history" aria-hidden="true" /> Ver auditoria de chaves
          </Link>
        </div>

        <form action={formAction} className="mt-4 flex flex-col gap-4" noValidate>
          {createError ? (
            <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
              <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
              <span>{createError}</span>
            </div>
          ) : null}

          <fieldset>
            <legend className="ct-label">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                  keyType === "grupo"
                    ? "border-[var(--border-active)] bg-[rgba(0,229,255,0.08)] text-white"
                    : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-muted)]"
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value="grupo"
                  checked={keyType === "grupo"}
                  onChange={() => setKeyType("grupo")}
                  className="accent-[var(--brand-primary)]"
                  disabled={createPending}
                />
                Grupo
              </label>
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                  keyType === "admin"
                    ? "border-[var(--border-active)] bg-[rgba(0,229,255,0.08)] text-white"
                    : "border-[var(--border-subtle)] bg-white/[0.02] text-[var(--text-muted)]"
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value="admin"
                  checked={keyType === "admin"}
                  onChange={() => setKeyType("admin")}
                  className="accent-[var(--brand-primary)]"
                  disabled={createPending}
                />
                Admin
              </label>
            </div>
            {createFieldErrors.type ? (
              <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                {createFieldErrors.type}
              </p>
            ) : null}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            {keyType === "grupo" ? (
              <div>
                <label htmlFor="key-group" className="ct-label">
                  Grupo
                </label>
                <select
                  key="group"
                  id="key-group"
                  name="group_id"
                  defaultValue=""
                  className="ct-select"
                  aria-invalid={createFieldErrors.group_id ? "true" : undefined}
                  disabled={createPending}
                >
                  <option value="">Selecione…</option>
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
                {createFieldErrors.group_id ? (
                  <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                    {createFieldErrors.group_id}
                  </p>
                ) : groups.length === 0 ? (
                  <p className="ct-help">Nenhum grupo cadastrado. Crie um na aba Grupos.</p>
                ) : (
                  <p className="ct-help">O usuário entra no grupo informado ao usar a chave.</p>
                )}
              </div>
            ) : (
              <div className="self-end">
                <p className="rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  A chave de admin não é vinculada a grupo: o usuário vira administrador{" "}
                  <span className="font-code">pendente</span> e aguarda aprovação.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="key-expires" className="ct-label">
                Validade ({keyType === "grupo" ? "dias" : "horas"})
              </label>
              <input
                key={`expires-${keyType}`}
                id="key-expires"
                name="expires_value"
                type="number"
                inputMode="numeric"
                min={1}
                max={keyType === "grupo" ? 90 : 168}
                defaultValue={keyType === "grupo" ? 7 : 48}
                className="ct-input"
                aria-invalid={createFieldErrors.expires_value ? "true" : undefined}
                disabled={createPending}
              />
              {createFieldErrors.expires_value ? (
                <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                  {createFieldErrors.expires_value}
                </p>
              ) : (
                <p className="ct-help">
                  {keyType === "grupo"
                    ? "Padrão: 7 dias. Máximo: 90 dias."
                    : "Padrão: 48 horas. Máximo: 168 horas (7 dias)."}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="key-max-uses" className="ct-label">
                Máximo de usos
              </label>
              {keyType === "grupo" ? (
                <>
                  <input
                    key="max-uses-grupo"
                    id="key-max-uses"
                    name="max_uses"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100000}
                    placeholder="50 (vazio = ilimitado)"
                    className="ct-input"
                    aria-invalid={createFieldErrors.max_uses ? "true" : undefined}
                    aria-describedby="key-max-uses-help"
                    disabled={createPending}
                  />
                  {createFieldErrors.max_uses ? (
                    <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
                      {createFieldErrors.max_uses}
                    </p>
                  ) : (
                    <p id="key-max-uses-help" className="ct-help">
                      Vazio = ilimitado dentro da validade. Sugestão: 50.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <input
                    id="key-max-uses"
                    type="number"
                    value={1}
                    disabled
                    readOnly
                    className="ct-input"
                    aria-describedby="key-max-uses-admin-help"
                  />
                  <p id="key-max-uses-admin-help" className="ct-help">
                    Campo travado: chave de admin é sempre de uso único (1 uso).
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-cta-primary btn-sm" disabled={createPending} aria-busy={createPending}>
              {createPending ? <PendingSpinner /> : <i className="bi bi-key" aria-hidden="true" />}
              {createPending ? "Gerando…" : "Gerar chave"}
            </button>
          </div>
        </form>

        {generatedCode && generatedType ? (
          <div className="ct-alert ct-alert-success mt-4 flex flex-col gap-2" role="status">
            <p className="flex items-start gap-2 text-sm text-white">
              <i className="bi bi-key-fill mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Chave de {generatedType === "grupo" ? "grupo" : "admin"} gerada. Este é o único momento em que o
                código aparece.
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-lg border border-[var(--border-active)] bg-black/30 px-3 py-2 font-code text-base font-semibold tracking-wider text-[var(--brand-primary)]">
                {formatAccessKey(generatedCode)}
              </code>
              <button
                type="button"
                className="btn-cta-primary btn-sm shrink-0"
                onClick={() => copyCode(generatedCode)}
              >
                <i className={`bi ${copiedCode ? "bi-check2" : "bi-clipboard"}`} aria-hidden="true" />
                {copiedCode ? "Copiado" : "Copiar"}
              </button>
            </div>
            <p className="flex items-start gap-1.5 text-xs text-amber-300">
              <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
              <span>Copie agora: este código não será exibido novamente.</span>
            </p>
          </div>
        ) : null}
      </section>

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-key"
          title="Nenhuma chave encontrada"
          description="Ajuste os filtros ou gere uma nova chave de acesso acima."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Prefixo</th>
                <th>Tipo</th>
                <th>Grupo</th>
                <th>Usos</th>
                <th>Expira em</th>
                <th>Status</th>
                <th>Criada por/em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((key) => {
                const confirmOpen = confirmRevokeId === key.id;
                const usesOpen = expandedKeyId === key.id;
                const busy = isPending && revokingId === key.id;
                return (
                  <Fragment key={key.id}>
                    <tr>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--brand-primary)]">
                        {key.codePrefix}…
                      </td>
                      <td>
                        <span className={key.type === "admin" ? "pill pill-alt" : "pill pill-info"}>
                          {key.type === "admin" ? "Admin" : "Grupo"}
                        </span>
                      </td>
                      <td className="text-sm text-[var(--text-main)]">
                        {key.groupName ?? <span className="text-[var(--text-subtle)]">—</span>}
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-main)]">
                        {key.uses} / {key.maxUses ?? "∞"}
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                        {formatDateTimeBR(key.expiresAt)}
                      </td>
                      <td>
                        <span className={STATUS_PILL[key.status]}>{STATUS_LABELS[key.status]}</span>
                      </td>
                      <td>
                        <p className="text-xs text-[var(--text-main)]">{key.createdByName ?? "—"}</p>
                        <p className="whitespace-nowrap font-code text-[0.7rem] text-[var(--text-subtle)]">
                          {formatDateTimeBR(key.createdAt)}
                        </p>
                      </td>
                      <td className="min-w-[190px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {key.status === "ativa" ? (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => toggleRevoke(key.id)}
                              disabled={isPending}
                              aria-expanded={confirmOpen}
                              aria-controls={`key-revoke-${key.id}`}
                            >
                              <i className="bi bi-slash-circle" aria-hidden="true" /> Revogar
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => setExpandedKeyId((current) => (current === key.id ? null : key.id))}
                            aria-expanded={usesOpen}
                            aria-controls={`key-uses-${key.id}`}
                          >
                            <i className={`bi ${usesOpen ? "bi-chevron-up" : "bi-people"}`} aria-hidden="true" />
                            Ver usos ({key.redemptions.length})
                          </button>
                        </div>

                        {confirmOpen ? (
                          <div
                            id={`key-revoke-${key.id}`}
                            className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2"
                            role="group"
                            aria-label="Confirmação de revogação"
                          >
                            <span className="text-xs">
                              Revogar esta chave? Quem ainda não usou não conseguirá mais.
                            </span>
                            {panelError ? (
                              <p className="text-xs text-red-300" role="alert">
                                {panelError}
                              </p>
                            ) : null}
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => confirmRevoke(key.id)}
                                disabled={busy}
                                aria-busy={busy}
                              >
                                {busy ? <PendingSpinner /> : null}
                                {busy ? "Revogando…" : "Confirmar revogação"}
                              </button>
                              <button
                                type="button"
                                className="btn-ghost btn-sm"
                                onClick={() => setConfirmRevokeId(null)}
                                disabled={busy}
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </td>
                    </tr>

                    {usesOpen ? (
                      <tr id={`key-uses-${key.id}`}>
                        <td colSpan={8} className="bg-white/[0.02]">
                          <p className="mb-2 font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">
                            Usos da chave {key.codePrefix}… ({key.redemptions.length})
                          </p>
                          {key.redemptions.length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)]">Nenhum uso ainda.</p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="ct-table !text-xs">
                                <thead>
                                  <tr>
                                    <th>Nome</th>
                                    <th>E-mail</th>
                                    <th>Grupo atual</th>
                                    <th>Data da redenção</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {key.redemptions.map((redemption) => (
                                    <tr key={`${redemption.profileId}-${redemption.redeemedAt}`}>
                                      <td className="text-[var(--text-main)]">{redemption.profileName}</td>
                                      <td className="break-all font-code text-[0.7rem] text-[var(--text-muted)]">
                                        {redemption.email ?? "—"}
                                      </td>
                                      <td className="text-[var(--text-main)]">
                                        {redemption.groupName ?? "—"}
                                      </td>
                                      <td className="whitespace-nowrap font-code text-[0.7rem] text-[var(--text-muted)]">
                                        {formatDateTimeBR(redemption.redeemedAt)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

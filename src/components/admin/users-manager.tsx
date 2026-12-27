"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, useTransition, type FormEvent } from "react";
import {
  approveAdminAction,
  inactivateUserAction,
  invalidateUserSessionsAction,
  reactivateUserAction,
  saveUserRoleAction,
} from "@/app/(app)/admin/usuarios/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { formatDateTimeBR } from "@/lib/format";
import { profileTypeLabel } from "@/lib/profile-labels";
import type { ProfileStatus, ProfileType } from "@/types/database";

export interface AdminUserRow {
  id: string;
  fullName: string;
  email: string | null;
  profileType: ProfileType;
  groupId: string | null;
  groupName: string | null;
  status: ProfileStatus;
  approvedByName: string | null;
  approvedAt: string | null;
  createdAt: string;
  emailConfirmed: boolean;
  emailConfirmedAt: string | null;
  lastSignInAt: string | null;
  permissionModules: string[];
  isSelf: boolean;
  isLastActiveSuperAdmin: boolean;
}

export interface AdminGroupOption {
  id: string;
  name: string;
}

interface UsersManagerProps {
  users: AdminUserRow[];
  groups: AdminGroupOption[];
}

type ActionType = "approve" | "inactivate" | "reactivate" | "role" | "invalidate";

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

function profilePill(type: ProfileType): string {
  if (type === "super_admin") return "pill pill-alt";
  if (type === "admin") return "pill pill-info";
  return "pill";
}

export function UsersManager({ users, groups }: UsersManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(users);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionPanel, setActionPanel] = useState<{ userId: string; type: ActionType } | null>(null);
  const [roleType, setRoleType] = useState<ProfileType>("user");
  const [roleGroupId, setRoleGroupId] = useState("");
  const [roleErrors, setRoleErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(users);
  }, [users]);

  function toggleDetails(id: string) {
    setExpandedId((current) => (current === id ? null : id));
  }

  function openPanel(user: AdminUserRow, type: ActionType) {
    setMessage(null);
    setError(null);
    setPanelError(null);
    setRoleErrors({});
    if (actionPanel && actionPanel.userId === user.id && actionPanel.type === type) {
      setActionPanel(null);
      return;
    }
    if (type === "role") {
      setRoleType(user.profileType);
      setRoleGroupId(user.groupId ?? "");
    }
    setActionPanel({ userId: user.id, type });
  }

  function runSimpleAction(userId: string, type: "approve" | "inactivate" | "reactivate" | "invalidate") {
    setMessage(null);
    setError(null);
    setPanelError(null);
    setPendingKey(`${type}:${userId}`);
    startTransition(async () => {
      const result =
        type === "approve"
          ? await approveAdminAction(userId)
          : type === "inactivate"
            ? await inactivateUserAction(userId)
            : type === "reactivate"
              ? await reactivateUserAction(userId)
              : await invalidateUserSessionsAction(userId);
      setPendingKey(null);
      if (result.ok) {
        setMessage(result.message ?? "Operação concluída.");
        setActionPanel(null);
        router.refresh();
      } else {
        setError(result.message);
        setPanelError(result.message);
      }
    });
  }

  function handleRoleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!actionPanel) return;
    const formData = new FormData();
    formData.set("user_id", actionPanel.userId);
    formData.set("profile_type", roleType);
    formData.set("group_id", roleType === "user" ? roleGroupId : "");
    setMessage(null);
    setError(null);
    setPanelError(null);
    setRoleErrors({});
    setPendingKey(`role:${actionPanel.userId}`);
    startTransition(async () => {
      const result = await saveUserRoleAction(null, formData);
      setPendingKey(null);
      if (result.ok) {
        setMessage(result.message ?? "Perfil alterado.");
        setActionPanel(null);
        router.refresh();
      } else {
        setRoleErrors(result.fieldErrors ?? {});
        setError(result.message);
        setPanelError(result.message);
      }
    });
  }

  async function copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 2000);
    } catch {
      // Área de transferência indisponível: o UUID continua visível.
    }
  }

  const busy = (type: ActionType, userId: string) => isPending && pendingKey === `${type}:${userId}`;

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && !actionPanel ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-people"
          title="Nenhum usuário encontrado"
          description="Ajuste os filtros ou limpe a busca para ver todas as contas."
        />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail (Auth)</th>
                <th>Perfil</th>
                <th>Grupo</th>
                <th>Status</th>
                <th>E-mail confirmado?</th>
                <th>Criado em</th>
                <th>Último acesso</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => {
                const panelOpen = actionPanel?.userId === user.id;
                const detailsOpen = expandedId === user.id;
                const canApprove = user.profileType === "admin" && user.status === "pendente";
                const canInactivate = user.status !== "inativo" && !user.isSelf && !user.isLastActiveSuperAdmin;
                const inactivateBlocked = user.status !== "inativo" && (user.isSelf || user.isLastActiveSuperAdmin);
                const canReactivate = user.status === "inativo";
                const roleBlocked = user.isSelf || user.isLastActiveSuperAdmin;
                const canInvalidate = user.status === "ativo" && !user.isSelf;
                return (
                  <Fragment key={user.id}>
                    <tr>
                      <td className="min-w-[200px]">
                        <p className="font-semibold text-white">{user.fullName}</p>
                        {user.profileType === "admin" && user.status === "pendente" ? (
                          <p className="mt-0.5 text-[0.7rem] text-amber-300">Admin — aguarda aprovação</p>
                        ) : null}
                        {user.profileType === "user" && user.status === "pendente" ? (
                          <p className="mt-0.5 text-[0.7rem] text-amber-300">Usuário — aguarda confirmação de e-mail</p>
                        ) : null}
                      </td>
                      <td className="max-w-[220px] break-all font-code text-xs text-[var(--text-main)]">
                        {user.email ?? <span className="text-[var(--text-subtle)]">— (Auth indisponível)</span>}
                      </td>
                      <td>
                        <span className={profilePill(user.profileType)}>
                          {profileTypeLabel(user.profileType, true)}
                        </span>
                      </td>
                      <td className="text-sm text-[var(--text-main)]">
                        {user.groupName ?? <span className="text-[var(--text-subtle)]">—</span>}
                      </td>
                      <td>
                        <span className={STATUS_PILL[user.status]}>{STATUS_LABELS[user.status]}</span>
                      </td>
                      <td>
                        <span className={user.emailConfirmed ? "pill pill-success" : "pill pill-warn"}>
                          {user.emailConfirmed ? "Sim" : "Não"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                        {formatDateTimeBR(user.createdAt)}
                      </td>
                      <td className="whitespace-nowrap font-code text-xs text-[var(--text-muted)]">
                        {user.lastSignInAt ? formatDateTimeBR(user.lastSignInAt) : "Nunca"}
                      </td>
                      <td className="min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canApprove ? (
                            <button
                              type="button"
                              className="btn-cta-primary btn-sm"
                              onClick={() => openPanel(user, "approve")}
                              disabled={isPending}
                              aria-expanded={panelOpen && actionPanel?.type === "approve"}
                              aria-controls={`user-action-${user.id}`}
                            >
                              <i className="bi bi-person-check" aria-hidden="true" /> Aprovar
                            </button>
                          ) : null}
                          {canInactivate ? (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              onClick={() => openPanel(user, "inactivate")}
                              disabled={isPending}
                              aria-expanded={panelOpen && actionPanel?.type === "inactivate"}
                              aria-controls={`user-action-${user.id}`}
                            >
                              <i className="bi bi-slash-circle" aria-hidden="true" /> Inativar
                            </button>
                          ) : null}
                          {inactivateBlocked ? (
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              disabled
                              title={
                                user.isSelf
                                  ? "Você não pode inativar a própria conta."
                                  : "O último Super Admin ativo não pode ser inativado."
                              }
                            >
                              <i className="bi bi-slash-circle" aria-hidden="true" /> Inativar
                            </button>
                          ) : null}
                          {canReactivate ? (
                            <button
                              type="button"
                              className="btn-cta-secondary btn-sm"
                              onClick={() => openPanel(user, "reactivate")}
                              disabled={isPending}
                              aria-expanded={panelOpen && actionPanel?.type === "reactivate"}
                              aria-controls={`user-action-${user.id}`}
                            >
                              <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Reativar
                            </button>
                          ) : null}
                          {!roleBlocked ? (
                            <button
                              type="button"
                              className="btn-cta-secondary btn-sm"
                              onClick={() => openPanel(user, "role")}
                              disabled={isPending}
                              aria-expanded={panelOpen && actionPanel?.type === "role"}
                              aria-controls={`user-action-${user.id}`}
                            >
                              <i className="bi bi-person-gear" aria-hidden="true" /> Alterar perfil
                            </button>
                          ) : null}
                          {user.profileType === "admin" ? (
                            <Link href={`/admin/permissoes?admin=${user.id}`} className="btn-ghost btn-sm">
                              <i className="bi bi-shield-check" aria-hidden="true" /> Permissões
                            </Link>
                          ) : null}
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => toggleDetails(user.id)}
                            aria-expanded={detailsOpen}
                            aria-controls={`user-details-${user.id}`}
                          >
                            <i className="bi bi-info-circle" aria-hidden="true" /> Detalhes
                          </button>
                        </div>
                      </td>
                    </tr>

                    {panelOpen && actionPanel ? (
                      <tr id={`user-action-${user.id}`}>
                        <td colSpan={9} className="bg-white/[0.02]">
                          {actionPanel.type === "approve" ? (
                            <div className="flex flex-col gap-2.5">
                              <p className="text-sm text-white">
                                Aprovar o administrador <strong>{user.fullName}</strong>? O status passa de{" "}
                                <span className="font-code">pendente</span> para{" "}
                                <span className="font-code">ativo</span> e o acesso ao painel é liberado.
                              </p>
                              {!user.emailConfirmed ? (
                                <p className="text-xs text-amber-300">
                                  <i className="bi bi-exclamation-triangle" aria-hidden="true" /> O e-mail ainda não foi
                                  confirmado: o login só funcionará depois que o administrador confirmar o e-mail.
                                </p>
                              ) : null}
                              {panelError ? <p className="text-xs text-red-300" role="alert">{panelError}</p> : null}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-cta-primary btn-sm"
                                  onClick={() => runSimpleAction(user.id, "approve")}
                                  disabled={busy("approve", user.id)}
                                  aria-busy={busy("approve", user.id)}
                                >
                                  {busy("approve", user.id) ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                                  {busy("approve", user.id) ? "Aprovando…" : "Confirmar aprovação"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setActionPanel(null)}
                                  disabled={isPending}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {actionPanel.type === "inactivate" ? (
                            <div className="flex flex-col gap-2.5">
                              <p className="text-sm text-white">
                                Inativar <strong>{user.fullName}</strong>? A conta perde o acesso imediatamente, o Auth é
                                bloqueado (ban) e as sessões ativas são invalidadas. O histórico de conteúdo é preservado.
                              </p>
                              {panelError ? <p className="text-xs text-red-300" role="alert">{panelError}</p> : null}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  onClick={() => runSimpleAction(user.id, "inactivate")}
                                  disabled={busy("inactivate", user.id)}
                                  aria-busy={busy("inactivate", user.id)}
                                >
                                  {busy("inactivate", user.id) ? <PendingSpinner /> : <i className="bi bi-slash-circle" aria-hidden="true" />}
                                  {busy("inactivate", user.id) ? "Inativando…" : "Confirmar inativação"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setActionPanel(null)}
                                  disabled={isPending}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {actionPanel.type === "reactivate" ? (
                            <div className="flex flex-col gap-2.5">
                              <p className="text-sm text-white">
                                Reativar <strong>{user.fullName}</strong>? O status volta para{" "}
                                <span className="font-code">ativo</span>, o bloqueio no Auth é removido (desban) e o
                                usuário pode entrar novamente.
                                {user.profileType === "admin" && !user.approvedAt ? (
                                  <span className="mt-1 block text-xs text-amber-300">
                                    Como administrador sem aprovação registrada, a aprovação será preenchida agora.
                                  </span>
                                ) : null}
                              </p>
                              {panelError ? <p className="text-xs text-red-300" role="alert">{panelError}</p> : null}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-cta-primary btn-sm"
                                  onClick={() => runSimpleAction(user.id, "reactivate")}
                                  disabled={busy("reactivate", user.id)}
                                  aria-busy={busy("reactivate", user.id)}
                                >
                                  {busy("reactivate", user.id) ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                                  {busy("reactivate", user.id) ? "Reativando…" : "Confirmar reativação"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setActionPanel(null)}
                                  disabled={isPending}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {actionPanel.type === "invalidate" ? (
                            <div className="flex flex-col gap-2.5">
                              <p className="text-sm text-white">
                                Invalidar todas as sessões ativas de <strong>{user.fullName}</strong>? Ele será
                                desconectado em todos os dispositivos e precisará entrar novamente.
                              </p>
                              {panelError ? <p className="text-xs text-red-300" role="alert">{panelError}</p> : null}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  className="btn-danger btn-sm"
                                  onClick={() => runSimpleAction(user.id, "invalidate")}
                                  disabled={busy("invalidate", user.id)}
                                  aria-busy={busy("invalidate", user.id)}
                                >
                                  {busy("invalidate", user.id) ? <PendingSpinner /> : <i className="bi bi-box-arrow-right" aria-hidden="true" />}
                                  {busy("invalidate", user.id) ? "Invalidando…" : "Confirmar invalidação"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setActionPanel(null)}
                                  disabled={isPending}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {actionPanel.type === "role" ? (
                            <form onSubmit={handleRoleSubmit} className="flex flex-col gap-3" noValidate>
                              <p className="text-sm text-white">
                                Alterar o perfil de <strong>{user.fullName}</strong>{" "}
                                <span className="text-xs text-[var(--text-muted)]">
                                  (atual: {profileTypeLabel(user.profileType, true)})
                                </span>
                              </p>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <label htmlFor={`role-type-${user.id}`} className="ct-label">Novo perfil</label>
                                  <select
                                    id={`role-type-${user.id}`}
                                    value={roleType}
                                    onChange={(event) => setRoleType(event.target.value as ProfileType)}
                                    className="ct-select"
                                  >
                                    <option value="user">{profileTypeLabel("user")}</option>
                                    <option value="admin">{profileTypeLabel("admin")}</option>
                                    <option value="super_admin">{profileTypeLabel("super_admin")}</option>
                                  </select>
                                </div>
                                {roleType === "user" ? (
                                  <div>
                                    <label htmlFor={`role-group-${user.id}`} className="ct-label">
                                      Grupo <span className="font-normal text-[var(--text-subtle)]">(obrigatório para usuário)</span>
                                    </label>
                                    <select
                                      id={`role-group-${user.id}`}
                                      value={roleGroupId}
                                      onChange={(event) => setRoleGroupId(event.target.value)}
                                      className="ct-select"
                                      aria-invalid={roleErrors.group_id ? "true" : undefined}
                                    >
                                      <option value="">Selecione…</option>
                                      {groups.map((group) => (
                                        <option key={group.id} value={group.id}>{group.name}</option>
                                      ))}
                                    </select>
                                    {roleErrors.group_id ? (
                                      <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{roleErrors.group_id}</p>
                                    ) : null}
                                  </div>
                                ) : (
                                  <p className="self-end text-xs text-[var(--text-muted)]">
                                    Administrador e Super Admin não pertencem a grupo; o vínculo de grupo é limpo.
                                  </p>
                                )}
                              </div>
                              {roleType !== "user" && user.groupId ? (
                                <p className="text-xs text-amber-300">
                                  <i className="bi bi-exclamation-triangle" aria-hidden="true" /> O grupo atual será
                                  removido ao promover este usuário.
                                </p>
                              ) : null}
                              {user.profileType === "admin" && roleType !== "admin" ? (
                                <p className="text-xs text-amber-300">
                                  <i className="bi bi-exclamation-triangle" aria-hidden="true" /> As permissões de admin
                                  deste usuário serão removidas.
                                </p>
                              ) : null}
                              {panelError ? <p className="text-xs text-red-300" role="alert">{panelError}</p> : null}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="submit"
                                  className="btn-cta-primary btn-sm"
                                  disabled={busy("role", user.id)}
                                  aria-busy={busy("role", user.id)}
                                >
                                  {busy("role", user.id) ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                                  {busy("role", user.id) ? "Salvando…" : "Salvar perfil"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm"
                                  onClick={() => setActionPanel(null)}
                                  disabled={isPending}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </form>
                          ) : null}
                        </td>
                      </tr>
                    ) : null}

                    {detailsOpen ? (
                      <tr id={`user-details-${user.id}`}>
                        <td colSpan={9} className="bg-white/[0.02]">
                          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                UUID do perfil
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="break-all font-code text-xs text-[var(--text-main)]">{user.id}</span>
                                <button
                                  type="button"
                                  className="btn-ghost btn-sm !px-2 !py-1"
                                  onClick={() => copyId(user.id)}
                                  aria-label="Copiar UUID"
                                >
                                  <i className={`bi ${copiedId === user.id ? "bi-check2" : "bi-clipboard"}`} aria-hidden="true" />{" "}
                                  {copiedId === user.id ? "Copiado" : "Copiar"}
                                </button>
                              </div>
                            </div>
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                Criado em
                              </p>
                              <p className="mt-1 text-xs text-[var(--text-main)]">{formatDateTimeBR(user.createdAt)}</p>
                            </div>
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                Aprovado por / em
                              </p>
                              <p className="mt-1 text-xs text-[var(--text-main)]">
                                {user.approvedAt || user.approvedByName
                                  ? `${user.approvedByName ?? "—"} · ${user.approvedAt ? formatDateTimeBR(user.approvedAt) : "—"}`
                                  : "—"}
                              </p>
                            </div>
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                E-mail confirmado em
                              </p>
                              <p className="mt-1 text-xs text-[var(--text-main)]">
                                {user.emailConfirmedAt ? formatDateTimeBR(user.emailConfirmedAt) : "Não confirmado"}
                              </p>
                            </div>
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                Último acesso
                              </p>
                              <p className="mt-1 text-xs text-[var(--text-main)]">
                                {user.lastSignInAt ? formatDateTimeBR(user.lastSignInAt) : "Nunca"}
                              </p>
                            </div>
                            <div>
                              <p className="font-code text-[0.65rem] uppercase tracking-wider text-[var(--text-subtle)]">
                                Permissões (módulos com alguma ação)
                              </p>
                              {user.profileType === "super_admin" ? (
                                <p className="mt-1 text-xs text-[var(--text-main)]">Acesso total (Super Admin)</p>
                              ) : user.profileType === "admin" ? (
                                user.permissionModules.length > 0 ? (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {user.permissionModules.map((moduleLabel) => (
                                      <span key={moduleLabel} className="pill">{moduleLabel}</span>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="mt-1 text-xs text-[var(--text-muted)]">Nenhuma permissão atribuída</p>
                                )
                              ) : (
                                <p className="mt-1 text-xs text-[var(--text-muted)]">— (usuário padrão)</p>
                              )}
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                            <Link href={`/admin/auditoria?ator=${user.id}`} className="btn-ghost btn-sm">
                              <i className="bi bi-clock-history" aria-hidden="true" /> Ver auditoria deste usuário
                            </Link>
                            {user.profileType === "admin" ? (
                              <Link href={`/admin/permissoes?admin=${user.id}`} className="btn-ghost btn-sm">
                                <i className="bi bi-shield-check" aria-hidden="true" /> Configurar permissões
                              </Link>
                            ) : null}
                            {canInvalidate ? (
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() => openPanel(user, "invalidate")}
                                disabled={isPending}
                                aria-expanded={panelOpen && actionPanel?.type === "invalidate"}
                                aria-controls={`user-action-${user.id}`}
                              >
                                <i className="bi bi-box-arrow-right" aria-hidden="true" /> Invalidar sessões
                              </button>
                            ) : null}
                            {!canInvalidate && user.isSelf ? (
                              <span className="text-xs text-[var(--text-subtle)]">
                                (Você não pode invalidar as próprias sessões por esta tela.)
                              </span>
                            ) : null}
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
      )}
    </div>
  );
}

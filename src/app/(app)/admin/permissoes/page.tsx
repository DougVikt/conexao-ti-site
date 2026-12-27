import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import {
  PermissionsManager,
  type PermissionAdminListItem,
  type PermissionHistoryChange,
  type PermissionHistoryItem,
} from "@/components/admin/permissions-manager";
import { AUDIT_ACTION_LABELS } from "@/lib/audit";
import { emptyPermissions, permissionsFromRows, type AdminPermissionRow } from "@/lib/auth/permissions";
import { requireSuperAdminPage } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import type { AdminModule, ProfileStatus } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Permissões — Admin Conexão TI" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AdminProfileRow {
  id: string;
  full_name: string;
  status: ProfileStatus;
}

interface RawPermissionRow {
  profile_id: string;
  module: AdminModule;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default async function AdminPermissoesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireSuperAdminPage("/admin/permissoes");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

  const q = first(params.q).trim().slice(0, 100);
  const rawAdmin = first(params.admin).trim();
  const requestedAdminId = UUID_RE.test(rawAdmin) ? rawAdmin : "";

  const [{ data: adminData, error: adminsError }, { data: permissionData }] = await Promise.all([
    ctx.supabase
      .from("profiles")
      .select("id, full_name, status")
      .eq("profile_type", "admin")
      .order("full_name", { ascending: true }),
    ctx.supabase
      .from("admin_permissions")
      .select("profile_id, module, can_create, can_update, can_delete"),
  ]);

  const allAdmins: AdminProfileRow[] = (adminData ?? []) as AdminProfileRow[];
  const rawPermissions: RawPermissionRow[] = (permissionData ?? []) as RawPermissionRow[];

  const rowsByProfile = new Map<string, AdminPermissionRow[]>();
  for (const row of rawPermissions) {
    const list = rowsByProfile.get(row.profile_id) ?? [];
    list.push({
      module: row.module,
      can_create: row.can_create,
      can_update: row.can_update,
      can_delete: row.can_delete,
    });
    rowsByProfile.set(row.profile_id, list);
  }

  const sortedAll = [...allAdmins].sort((a, b) => {
    const aOrder = a.status === "ativo" ? 0 : 1;
    const bOrder = b.status === "ativo" ? 0 : 1;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return a.full_name.localeCompare(b.full_name, "pt-BR", { sensitivity: "base" });
  });

  const filteredAdmins = q
    ? sortedAll.filter((admin) => normalize(admin.full_name).includes(normalize(q)))
    : sortedAll;

  const requestedAdmin = requestedAdminId
    ? allAdmins.find((admin) => admin.id === requestedAdminId) ?? null
    : null;
  const selectedAdmin = requestedAdmin ?? filteredAdmins.find((admin) => admin.status === "ativo") ?? null;

  const adminList: PermissionAdminListItem[] = filteredAdmins.map((admin) => {
    const rows = rowsByProfile.get(admin.id) ?? [];
    const map = permissionsFromRows(rows);
    const enabledModules = Object.values(map).filter(
      (cell) => Boolean(cell && (cell.create || cell.update || cell.delete)),
    ).length;
    return {
      id: admin.id,
      fullName: admin.full_name,
      status: admin.status,
      enabledModules,
    };
  });

  const initialPermissions = selectedAdmin
    ? permissionsFromRows(rowsByProfile.get(selectedAdmin.id) ?? [])
    : emptyPermissions();

  // Histórico recente: últimos 5 registros de auditoria de permissões deste admin.
  let history: PermissionHistoryItem[] = [];
  if (selectedAdmin) {
    try {
      const { data: logData } = await ctx.supabase
        .from("audit_logs")
        .select("id, actor_id, action, created_at")
        .eq("entity", "admin_permissions")
        .eq("entity_id", selectedAdmin.id)
        .order("created_at", { ascending: false })
        .limit(5);

      const logs = (logData ?? []) as {
        id: string;
        actor_id: string | null;
        action: string;
        created_at: string;
      }[];
      const logIds = logs.map((log) => log.id);
      const actorIds = Array.from(
        new Set(logs.map((log) => log.actor_id).filter((id): id is string => Boolean(id))),
      );

      const changesByLog = new Map<string, PermissionHistoryChange[]>();
      if (logIds.length > 0) {
        const { data: changeData } = await ctx.supabase
          .from("audit_log_changes")
          .select("audit_log_id, field, old_value, new_value")
          .in("audit_log_id", logIds);
        for (const change of changeData ?? []) {
          const list = changesByLog.get(change.audit_log_id) ?? [];
          list.push({
            field: change.field,
            oldValue: change.old_value,
            newValue: change.new_value,
          });
          changesByLog.set(change.audit_log_id, list);
        }
      }

      const actorNames = new Map<string, string>();
      if (actorIds.length > 0) {
        const { data: actorData } = await ctx.supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", actorIds);
        for (const actor of actorData ?? []) actorNames.set(actor.id, actor.full_name);
      }

      history = logs.map((log) => ({
        id: log.id,
        createdAt: log.created_at,
        actorName: log.actor_id ? actorNames.get(log.actor_id) ?? "Usuário removido" : "Sistema",
        actionLabel: AUDIT_ACTION_LABELS[log.action] ?? log.action,
        changes: changesByLog.get(log.id) ?? [],
      }));
    } catch {
      history = [];
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Sistema"
        title="Permissões"
        description="Defina quais módulos e ações cada administrador padrão pode usar. O Super Admin tem acesso total e não aparece nesta lista. Permissões só valem para admins ativos."
        actions={
          <Link href="/admin/auditoria?entidade=admin_permissions" className="btn-ghost btn-sm">
            <i className="bi bi-clock-history" aria-hidden="true" /> Ver auditoria
          </Link>
        }
      />

      {adminsError ? (
        <div className="ct-alert ct-alert-error flex flex-wrap items-center justify-between gap-2" role="alert">
          <span className="flex items-start gap-2">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>Não foi possível carregar os administradores. Tente atualizar a página.</span>
          </span>
          <a href="/admin/permissoes" className="btn-ghost btn-sm">
            <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Tentar novamente
          </a>
        </div>
      ) : null}

      <PermissionsManager
        admins={adminList}
        hasAnyAdmins={allAdmins.length > 0}
        q={q}
        selectedAdminId={selectedAdmin?.id ?? null}
        selectedAdminName={selectedAdmin?.full_name ?? null}
        selectedAdminStatus={selectedAdmin?.status ?? null}
        initialPermissions={initialPermissions}
        initialHistory={history}
      />
    </div>
  );
}

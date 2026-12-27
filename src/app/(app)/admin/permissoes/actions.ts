"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runSuperAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import {
  ADMIN_ACTIONS,
  ADMIN_MODULES,
  emptyPermissions,
  permissionsFromRows,
  type PermissionsMap,
} from "@/lib/auth/permissions";
import { permissionsPayloadSchema } from "@/lib/validations/system";
import type { AdminModule } from "@/types/database";

function revalidatePermissions() {
  revalidatePath("/admin/permissoes");
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin", "layout");
}

/**
 * Salva a matriz de permissões de um administrador padrão.
 * Valida no servidor, exige Super Admin, calcula o diff contra o banco e
 * grava um único audit_logs com uma mudança por campo {module}.{action}.
 */
export async function saveAdminPermissionsAction(payload: unknown): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    const parsed = permissionsPayloadSchema.safeParse(payload);
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const adminId = input.admin_id;

    const { data: target, error: targetError } = await admin
      .from("profiles")
      .select("id, profile_type")
      .eq("id", adminId)
      .maybeSingle();
    if (targetError) return mapDatabaseError(targetError);
    if (!target) return fail("Administrador não encontrado.");
    if (target.profile_type !== "admin") {
      return fail("Somente administradores padrão têm permissões granulares configuráveis.");
    }

    const { data: existingRows, error: existingError } = await admin
      .from("admin_permissions")
      .select("module, can_create, can_update, can_delete")
      .eq("profile_id", adminId);
    if (existingError) return mapDatabaseError(existingError);
    const oldMap = permissionsFromRows(existingRows ?? []);

    const newMap: PermissionsMap = emptyPermissions();
    for (const moduleKey of ADMIN_MODULES) {
      const cell = input.permissions[moduleKey];
      newMap[moduleKey] = {
        create: Boolean(cell?.create),
        update: Boolean(cell?.update),
        delete: Boolean(cell?.delete),
      };
    }

    const changes: AuditChangeInput[] = [];
    const changedModules: AdminModule[] = [];
    for (const moduleKey of ADMIN_MODULES) {
      let moduleChanged = false;
      for (const action of ADMIN_ACTIONS) {
        const oldValue = oldMap[moduleKey][action];
        const newValue = newMap[moduleKey][action];
        if (oldValue !== newValue) {
          moduleChanged = true;
          changes.push({
            field: `${moduleKey}.${action}`,
            oldValue,
            newValue,
          });
        }
      }
      if (moduleChanged) changedModules.push(moduleKey);
    }

    if (changes.length === 0) {
      return { ok: true, message: "Nenhuma alteração para salvar." };
    }

    const toDelete = changedModules.filter((moduleKey) => {
      const cell = newMap[moduleKey];
      return !cell.create && !cell.update && !cell.delete;
    });
    const toUpsert = changedModules.filter((moduleKey) => !toDelete.includes(moduleKey));

    if (toDelete.length > 0) {
      const { error: deleteError } = await admin
        .from("admin_permissions")
        .delete()
        .eq("profile_id", adminId)
        .in("module", toDelete);
      if (deleteError) return mapDatabaseError(deleteError);
    }

    if (toUpsert.length > 0) {
      const rows = toUpsert.map((moduleKey) => ({
        profile_id: adminId,
        module: moduleKey,
        can_create: newMap[moduleKey].create,
        can_update: newMap[moduleKey].update,
        can_delete: newMap[moduleKey].delete,
        created_by: profile.id,
      }));
      const { error: upsertError } = await admin
        .from("admin_permissions")
        .upsert(rows, { onConflict: "profile_id,module" });
      if (upsertError) return mapDatabaseError(upsertError);
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "admin_permissions.updated",
      entity: "admin_permissions",
      entityId: adminId,
      changes,
    });

    revalidatePermissions();
    return { ok: true, message: "Permissões salvas." };
  });
}

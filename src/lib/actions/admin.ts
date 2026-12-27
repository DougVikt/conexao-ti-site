import "server-only";

import { fail, type ActionResult } from "@/lib/action-result";
import { FORBIDDEN_ACTION_ERROR, GENERIC_ACTION_ERROR } from "@/lib/actions/helpers";
import { canPerform, type AdminAction } from "@/lib/auth/permissions";
import { loadAdminPermissions } from "@/lib/auth/permissions-server";
import { requireActiveProfile, SessionError, type ActiveProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AdminModule } from "@/types/database";

export interface AdminActionContext {
  profile: ActiveProfile;
  supabase: Awaited<ReturnType<typeof createClient>>;
  isSuperAdmin: boolean;
}

export interface SuperAdminActionContext {
  profile: ActiveProfile;
  admin: ReturnType<typeof createAdminClient>;
}

function sessionFailure(error: SessionError): ActionResult<never> {
  return fail(
    error.code === "idle"
      ? "Sua sessão expirou por inatividade. Entre novamente."
      : "Sua sessão expirou. Entre novamente.",
    "session_expired",
  );
}

/**
 * Executa uma Server Action administrativa revalidando sessão ativa + perfil
 * admin/super_admin + permissão granular (módulo/ação) no servidor.
 */
export async function runAdminAction<T = undefined>(
  module: AdminModule,
  action: AdminAction,
  handler: (ctx: AdminActionContext) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const profile = await requireActiveProfile();
    if (profile.profileType === "user") return fail(FORBIDDEN_ACTION_ERROR, "forbidden");
    const isSuperAdmin = profile.profileType === "super_admin";
    if (!isSuperAdmin) {
      const permissions = await loadAdminPermissions(profile.id, profile.profileType);
      if (!canPerform(profile.profileType, permissions, module, action)) {
        return fail(FORBIDDEN_ACTION_ERROR, "forbidden");
      }
    }
    const supabase = await createClient();
    return await handler({ profile, supabase, isSuperAdmin });
  } catch (error) {
    if (error instanceof SessionError) return sessionFailure(error);
    console.error("[admin-action]", module, action, error instanceof Error ? error.name : "unknown");
    return fail(GENERIC_ACTION_ERROR);
  }
}

/**
 * Server Action exclusiva do Super Admin ativo. Fornece o cliente
 * service_role apenas no servidor (Admin API do Auth, auditoria).
 */
export async function runSuperAdminAction<T = undefined>(
  handler: (ctx: SuperAdminActionContext) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const profile = await requireActiveProfile();
    if (profile.profileType !== "super_admin") return fail(FORBIDDEN_ACTION_ERROR, "forbidden");
    return await handler({ profile, admin: createAdminClient() });
  } catch (error) {
    if (error instanceof SessionError) return sessionFailure(error);
    console.error("[super-admin-action]", error instanceof Error ? error.name : "unknown");
    return fail(GENERIC_ACTION_ERROR);
  }
}

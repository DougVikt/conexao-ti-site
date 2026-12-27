import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  canAccessModule,
  canPerform,
  emptyPermissions,
  permissionsFromRows,
  type AdminAction,
  type PermissionsMap,
} from "./permissions";
import { requireActiveProfile, requireActiveProfileOrRedirect, type ActiveProfile } from "./session";
import type { AdminModule } from "@/types/database";

export interface AdminContext {
  profile: ActiveProfile;
  permissions: PermissionsMap;
  isSuperAdmin: boolean;
  supabase: Awaited<ReturnType<typeof createClient>>;
}

/** Carrega as permissões do admin usando o cliente de sessão (RLS). */
export async function loadAdminPermissions(profileId: string, profileType: string): Promise<PermissionsMap> {
  if (profileType !== "admin") return emptyPermissions();
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_permissions")
    .select("module, can_create, can_update, can_delete")
    .eq("profile_id", profileId);
  if (!data) return emptyPermissions();
  return permissionsFromRows(data);
}

/**
 * Contexto administrativo para páginas: exige sessão ativa + perfil
 * admin/super_admin. Redireciona usuário comum para /inicio e sessão
 * inválida/expirada para /login.
 */
export async function getAdminContext(nextPath?: string): Promise<AdminContext> {
  const profile = await requireActiveProfileOrRedirect(nextPath);
  if (profile.profileType === "user") redirect("/inicio");
  const [permissions, supabase] = await Promise.all([
    loadAdminPermissions(profile.id, profile.profileType),
    createClient(),
  ]);
  return { profile, permissions, isSuperAdmin: profile.profileType === "super_admin", supabase };
}

/** Igual a getAdminContext, mas exige acesso ao módulo (senão volta a /admin). */
export async function requireAdminModule(module: AdminModule, nextPath?: string): Promise<AdminContext> {
  const ctx = await getAdminContext(nextPath);
  if (!canAccessModule(ctx.profile.profileType, ctx.permissions, module)) redirect("/admin");
  return ctx;
}

/** Exclusivo do Super Admin: admin padrão é redirecionado a /admin. */
export async function requireSuperAdminPage(nextPath?: string): Promise<AdminContext> {
  const ctx = await getAdminContext(nextPath);
  if (!ctx.isSuperAdmin) redirect("/admin");
  return ctx;
}

/**
 * Para Server Actions / Route Handlers: exige sessão ativa e (se informado)
 * perfil admin/super_admin com permissão para a ação. Retorna null quando
 * sem permissão (o chamador responde 401/403).
 */
export async function authorizeAdminAction(module?: AdminModule, action?: AdminAction): Promise<{
  profile: ActiveProfile;
  supabase: Awaited<ReturnType<typeof createClient>>;
} | null> {
  let profile: ActiveProfile;
  try {
    profile = await requireActiveProfile();
  } catch {
    return null;
  }
  if (profile.profileType === "user") return null;
  if (module && action) {
    const permissions = await loadAdminPermissions(profile.id, profile.profileType);
    if (!canPerform(profile.profileType, permissions, module, action)) return null;
  }
  const supabase = await createClient();
  return { profile, supabase };
}

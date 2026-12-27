"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runSuperAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import { formString } from "@/lib/form-data";
import type { createAdminClient } from "@/lib/supabase/admin";
import { roleChangeSchema } from "@/lib/validations/system";
import type { ProfileType } from "@/types/database";

const BAN_FOREVER = "876000h"; // ~100 anos: inativação até reativação manual

function revalidateUsers() {
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin/permissoes");
  revalidatePath("/admin", "layout");
}

async function countActiveSuperAdmins(admin: ReturnType<typeof createAdminClient>) {
  const { count, error } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("profile_type", "super_admin")
    .eq("status", "ativo");
  if (error) throw error;
  return count ?? 0;
}

/** Aprova um administrador pendente (status → ativo). */
export async function approveAdminAction(userId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(userId).success) return fail("Usuário inválido.", "validation_error");

    const { data: target, error: fetchError } = await admin
      .from("profiles")
      .select("id, profile_type, status, approved_by, approved_at")
      .eq("id", userId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!target) return fail("Usuário não encontrado.");
    if (target.profile_type !== "admin") {
      return fail("Somente administradores aguardando aprovação podem ser aprovados por esta ação.");
    }
    if (target.status !== "pendente") return fail("Este administrador não está mais pendente de aprovação.");

    const nowIso = new Date().toISOString();
    const { data, error } = await admin
      .from("profiles")
      .update({ status: "ativo", approved_by: profile.id, approved_at: nowIso })
      .eq("id", userId)
      .eq("status", "pendente")
      .select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Não foi possível aprovar o administrador. Atualize a página e tente novamente.");

    await writeAuditLog({
      actorId: profile.id,
      action: "profile.approved",
      entity: "profiles",
      entityId: userId,
      changes: [
        { field: "status", oldValue: "pendente", newValue: "ativo" },
        { field: "approved_by", oldValue: target.approved_by, newValue: profile.id },
        { field: "approved_at", oldValue: target.approved_at, newValue: nowIso },
      ],
    });

    // Aviso sobre confirmação de e-mail (o login só funciona com e-mail confirmado).
    let emailConfirmed = true;
    try {
      const { data: authData } = await admin.auth.admin.getUserById(userId);
      emailConfirmed = Boolean(authData.user?.email_confirmed_at);
    } catch {
      // Sem dados do Auth: mantém mensagem padrão.
    }

    revalidateUsers();
    return {
      ok: true,
      message: emailConfirmed
        ? "Administrador aprovado. O acesso ao painel já está liberado."
        : "Administrador aprovado. Atenção: o e-mail ainda não foi confirmado — o login só funcionará após a confirmação.",
    };
  });
}

/** Inativa um usuário: status inativo + ban no Auth + invalidação de sessões. */
export async function inactivateUserAction(userId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(userId).success) return fail("Usuário inválido.", "validation_error");
    if (userId === profile.id) return fail("Você não pode inativar a própria conta.");

    const { data: target, error: fetchError } = await admin
      .from("profiles")
      .select("id, profile_type, status")
      .eq("id", userId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!target) return fail("Usuário não encontrado.");
    if (target.status === "inativo") return fail("Este usuário já está inativo.");

    if (target.profile_type === "super_admin" && target.status === "ativo") {
      try {
        const activeSupers = await countActiveSuperAdmins(admin);
        if (activeSupers <= 1) {
          return fail("Não é possível inativar o último Super Admin ativo.");
        }
      } catch {
        return fail("Não foi possível verificar os Super Admins ativos. Tente novamente.");
      }
    }

    const { data, error } = await admin
      .from("profiles")
      .update({ status: "inativo" })
      .eq("id", userId)
      .select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Não foi possível inativar o usuário. Atualize a página e tente novamente.");

    // Ban + invalidação de sessões no Supabase Auth (melhor esforço após a
    // fonte de verdade do status; is_active_profile() já bloqueia o acesso).
    try {
      const { error: banError } = await admin.auth.admin.updateUserById(userId, { ban_duration: BAN_FOREVER });
      if (banError) console.error("[usuarios] falha ao banir no Auth", banError.code ?? banError.name ?? "unknown");
    } catch (error) {
      console.error("[usuarios] erro ao banir no Auth", error instanceof Error ? error.name : "erro");
    }
    try {
      const { error: signOutError } = await admin.auth.admin.signOut(userId, "global");
      if (signOutError) {
        console.error("[usuarios] falha ao invalidar sessões", signOutError.code ?? signOutError.name ?? "unknown");
      }
    } catch (error) {
      console.error("[usuarios] erro ao invalidar sessões", error instanceof Error ? error.name : "erro");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "profile.inactivated",
      entity: "profiles",
      entityId: userId,
      changes: [
        { field: "status", oldValue: target.status, newValue: "inativo" },
        { field: "sessions_invalidated", oldValue: false, newValue: true },
      ],
    });

    revalidateUsers();
    return {
      ok: true,
      message: "Usuário inativado. O acesso foi bloqueado e as sessões ativas foram invalidadas.",
    };
  });
}

/** Reativa um usuário inativo (status → ativo + desban no Auth). */
export async function reactivateUserAction(userId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(userId).success) return fail("Usuário inválido.", "validation_error");

    const { data: target, error: fetchError } = await admin
      .from("profiles")
      .select("id, profile_type, status, approved_by, approved_at")
      .eq("id", userId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!target) return fail("Usuário não encontrado.");
    if (target.status !== "inativo") return fail("Somente usuários inativos podem ser reativados.");

    const nowIso = new Date().toISOString();
    const changes: AuditChangeInput[] = [{ field: "status", oldValue: "inativo", newValue: "ativo" }];
    const payload: { status: "ativo"; approved_by?: string; approved_at?: string } = { status: "ativo" };

    // Admin reativado sem aprovação registrada recebe a aprovação agora.
    if (target.profile_type === "admin" && (!target.approved_at || !target.approved_by)) {
      const approvedBy = target.approved_by ?? profile.id;
      const approvedAt = target.approved_at ?? nowIso;
      payload.approved_by = approvedBy;
      payload.approved_at = approvedAt;
      changes.push({ field: "approved_by", oldValue: target.approved_by, newValue: approvedBy });
      changes.push({ field: "approved_at", oldValue: target.approved_at, newValue: approvedAt });
    }

    const { data, error } = await admin.from("profiles").update(payload).eq("id", userId).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Não foi possível reativar o usuário. Atualize a página e tente novamente.");

    try {
      const { error: unbanError } = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
      if (unbanError) console.error("[usuarios] falha ao desbanir no Auth", unbanError.code ?? unbanError.name ?? "unknown");
    } catch (error) {
      console.error("[usuarios] erro ao desbanir no Auth", error instanceof Error ? error.name : "erro");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "profile.reactivated",
      entity: "profiles",
      entityId: userId,
      changes,
    });

    revalidateUsers();
    return { ok: true, message: "Usuário reativado. O acesso foi restabelecido." };
  });
}

/** Invalida todas as sessões ativas do usuário (signOut global no Auth). */
export async function invalidateUserSessionsAction(userId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(userId).success) return fail("Usuário inválido.", "validation_error");
    if (userId === profile.id) return fail("Você não pode invalidar as próprias sessões por esta tela.");

    const { data: target, error: fetchError } = await admin
      .from("profiles")
      .select("id, status")
      .eq("id", userId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!target) return fail("Usuário não encontrado.");
    if (target.status !== "ativo") return fail("Somente usuários ativos possuem sessões para invalidar.");

    try {
      const { error } = await admin.auth.admin.signOut(userId, "global");
      if (error) {
        console.error("[usuarios] falha ao invalidar sessões", error.code ?? error.name ?? "unknown");
        return fail("Não foi possível invalidar as sessões agora. Tente novamente.");
      }
    } catch (error) {
      console.error("[usuarios] erro ao invalidar sessões", error instanceof Error ? error.name : "erro");
      return fail("Não foi possível invalidar as sessões agora. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "profile.sessions_invalidated",
      entity: "profiles",
      entityId: userId,
    });

    return { ok: true, message: "Sessões do usuário invalidadas. Ele precisará entrar novamente." };
  });
}

/** Altera o perfil (user/admin/super_admin) e, quando aplicável, o grupo. */
export async function saveUserRoleAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    const parsed = roleChangeSchema.safeParse({
      user_id: formString(formData, "user_id"),
      profile_type: formString(formData, "profile_type"),
      group_id: formString(formData, "group_id"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const newType = input.profile_type as ProfileType;

    const { data: target, error: fetchError } = await admin
      .from("profiles")
      .select("id, profile_type, group_id, status")
      .eq("id", input.user_id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!target) return fail("Usuário não encontrado.");

    if (target.profile_type === newType) {
      return fail("O perfil selecionado é o mesmo que o usuário já possui.");
    }

    if (target.id === profile.id) {
      return fail("Você não pode rebaixar o próprio perfil.");
    }

    if (target.profile_type === "super_admin" && newType !== "super_admin" && target.status === "ativo") {
      try {
        const activeSupers = await countActiveSuperAdmins(admin);
        if (activeSupers <= 1) {
          return fail("Não é possível rebaixar o último Super Admin ativo.");
        }
      } catch {
        return fail("Não foi possível verificar os Super Admins ativos. Tente novamente.");
      }
    }

    let newGroupId: string | null = null;

    if (newType === "user") {
      // user → exige grupo existente (admin/super_admin → user também).
      if (!input.group_id) {
        return fail("Selecione um grupo para o usuário.", "validation_error", {
          group_id: "Selecione um grupo.",
        });
      }
      const { data: group, error: groupError } = await admin
        .from("groups")
        .select("id")
        .eq("id", input.group_id)
        .maybeSingle();
      if (groupError) return mapDatabaseError(groupError);
      if (!group) {
        return fail("Grupo inválido ou inexistente.", "validation_error", {
          group_id: "Selecione um grupo válido.",
        });
      }
      newGroupId = group.id;
    } else {
      // Admin/Super Admin não pertencem a grupo (constraint profiles_staff_without_group).
      newGroupId = null;
    }

    const { data, error } = await admin
      .from("profiles")
      .update({ profile_type: newType, group_id: newGroupId })
      .eq("id", input.user_id)
      .select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Não foi possível alterar o perfil. Atualize a página e tente novamente.");

    // Ao deixar de ser admin padrão, remove as permissões granulares.
    if (newType !== "admin") {
      const { error: permError } = await admin
        .from("admin_permissions")
        .delete()
        .eq("profile_id", input.user_id);
      if (permError) {
        console.error("[usuarios] falha ao limpar permissões", permError.code ?? permError.name ?? "unknown");
      }
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "profile.type_changed",
      entity: "profiles",
      entityId: input.user_id,
      changes: [
        { field: "profile_type", oldValue: target.profile_type, newValue: newType },
        { field: "group_id", oldValue: target.group_id, newValue: newGroupId },
      ],
    });

    revalidateUsers();
    return {
      ok: true,
      message:
        newType === "user"
          ? "Perfil alterado para usuário (aluno). Permissões de admin removidas."
          : newType === "admin"
            ? "Perfil alterado para administrador. Configure as permissões em Permissões."
            : "Perfil alterado para Super Admin.",
    };
  });
}

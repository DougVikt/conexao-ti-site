"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runSuperAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import { accessKeyPrefix, generateAccessKey, hashAccessKey } from "@/lib/auth/access-key";
import { formString } from "@/lib/form-data";
import { generateUniqueSlug } from "@/lib/slug";
import { accessKeySchema, groupSchema } from "@/lib/validations/system";

export interface CreatedAccessKeyData {
  code: string;
  type: "grupo" | "admin";
}

function revalidateKeys() {
  revalidatePath("/admin/chaves");
  revalidatePath("/admin", "layout");
}

function revalidateGroups() {
  revalidatePath("/admin/chaves");
  revalidatePath("/admin/usuarios");
  revalidatePath("/admin", "layout");
  revalidatePath("/inicio", "layout");
}

function mapGroupError(error: { code?: string | null; message?: string | null }): ActionResult<never> {
  if (error.code === "23505") {
    if ((error.message ?? "").includes("slug")) {
      return fail("Já existe um grupo com este slug.", "slug_taken", {
        slug: "Este slug já está em uso.",
      });
    }
    if ((error.message ?? "").includes("name")) {
      return fail("Já existe um grupo com este nome.", "name_taken", {
        name: "Este nome já está em uso.",
      });
    }
  }
  return mapDatabaseError(error);
}

/**
 * Gera uma chave de acesso nova. O código em texto puro é retornado uma única
 * vez no resultado da action; o banco guarda apenas hash SHA-256 + prefixo.
 */
export async function createAccessKeyAction(
  _prev: ActionResult<CreatedAccessKeyData> | null,
  formData: FormData,
): Promise<ActionResult<CreatedAccessKeyData>> {
  return runSuperAdminAction<CreatedAccessKeyData>(async ({ profile, admin }) => {
    const parsed = accessKeySchema.safeParse({
      type: formString(formData, "type"),
      group_id: formString(formData, "group_id"),
      expires_value: formString(formData, "expires_value"),
      max_uses: formString(formData, "max_uses"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;

    let groupName: string | null = null;
    if (input.type === "grupo") {
      if (!input.group_id) {
        return fail("Selecione o grupo da chave.", "validation_error", {
          group_id: "Selecione o grupo da chave.",
        });
      }
      const { data: group, error: groupError } = await admin
        .from("groups")
        .select("id, name")
        .eq("id", input.group_id)
        .maybeSingle();
      if (groupError) return mapDatabaseError(groupError);
      if (!group) {
        return fail("Grupo selecionado não existe.", "validation_error", {
          group_id: "Selecione um grupo válido.",
        });
      }
      groupName = group.name;
    }

    const now = new Date();
    const durationHours = input.type === "grupo" ? input.expires_value * 24 : input.expires_value;
    const expiresAt = new Date(now.getTime() + durationHours * 60 * 60 * 1000);

    const code = generateAccessKey();
    const codeHash = await hashAccessKey(code);
    const prefix = accessKeyPrefix(code);

    const { data: inserted, error: insertError } = await admin
      .from("access_keys")
      .insert({
        code_hash: codeHash,
        code_prefix: prefix,
        group_id: input.type === "grupo" ? input.group_id : null,
        max_uses: input.max_uses,
        expires_at: expiresAt.toISOString(),
        created_by: profile.id,
      })
      .select("id")
      .single();
    if (insertError || !inserted) {
      if (insertError) return mapDatabaseError(insertError);
      return fail("Não foi possível gerar a chave. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "access_key.created",
      entity: "access_keys",
      entityId: inserted.id,
      changes: [
        { field: "tipo", oldValue: null, newValue: input.type },
        { field: "grupo", oldValue: null, newValue: groupName },
        { field: "max_uses", oldValue: null, newValue: input.max_uses },
        { field: "expires_at", oldValue: null, newValue: expiresAt.toISOString() },
      ],
    });

    revalidateKeys();
    return {
      ok: true,
      message: input.type === "grupo" ? "Chave de grupo gerada." : "Chave de admin gerada.",
      data: { code, type: input.type },
    };
  });
}

/** Revoga uma chave ativa (não expirada, não esgotada e não revogada). */
export async function revokeAccessKeyAction(keyId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(keyId).success) return fail("Chave inválida.", "validation_error");

    const { data: key, error: fetchError } = await admin
      .from("access_keys")
      .select("id, group_id, max_uses, expires_at, revoked_at, revoked_by, code_prefix, created_at")
      .eq("id", keyId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!key) return fail("Chave não encontrada.");
    if (key.revoked_at) return fail("Esta chave já foi revogada.");
    if (new Date(key.expires_at).getTime() <= Date.now()) {
      return fail("Chaves expiradas não podem ser revogadas.");
    }
    if (key.max_uses !== null) {
      const { count, error: countError } = await admin
        .from("access_key_redemptions")
        .select("access_key_id", { count: "exact", head: true })
        .eq("access_key_id", keyId);
      if (countError) return mapDatabaseError(countError);
      if ((count ?? 0) >= key.max_uses) {
        return fail("Chaves esgotadas não podem ser revogadas.");
      }
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateError } = await admin
      .from("access_keys")
      .update({ revoked_at: nowIso, revoked_by: profile.id })
      .eq("id", keyId)
      .is("revoked_at", null)
      .select("id");
    if (updateError) return mapDatabaseError(updateError);
    if (!updated || updated.length === 0) {
      return fail("Não foi possível revogar a chave. Atualize a página e tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "access_key.revoked",
      entity: "access_keys",
      entityId: keyId,
      changes: [
        { field: "revoked_at", oldValue: null, newValue: nowIso },
        { field: "revoked_by", oldValue: null, newValue: profile.id },
      ],
    });

    revalidateKeys();
    return { ok: true, message: "Chave revogada. Quem ainda não usou não conseguirá mais." };
  });
}

/** Cria ou atualiza um grupo. Slug vazio é gerado automaticamente a partir do nome. */
export async function saveGroupAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    const parsed = groupSchema.safeParse({
      id: formString(formData, "id"),
      name: formString(formData, "name"),
      slug: formString(formData, "slug"),
      description: formString(formData, "description"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const editingId = input.id;

    if (editingId) {
      if (!z.uuid().safeParse(editingId).success) return fail("Grupo inválido.", "validation_error");
      const { data: existing, error: fetchError } = await admin
        .from("groups")
        .select("id, name, slug, description")
        .eq("id", editingId)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Grupo não encontrado.");

      const slug = input.slug || (await generateUniqueSlug("groups", input.name, editingId));
      if (input.slug) {
        const { data: conflict, error: conflictError } = await admin
          .from("groups")
          .select("id")
          .eq("slug", input.slug)
          .neq("id", editingId)
          .maybeSingle();
        if (conflictError) return mapDatabaseError(conflictError);
        if (conflict) {
          return fail("Já existe um grupo com este slug.", "slug_taken", {
            slug: "Este slug já está em uso.",
          });
        }
      }

      const { error: updateError } = await admin
        .from("groups")
        .update({ name: input.name, slug, description: input.description })
        .eq("id", editingId);
      if (updateError) return mapGroupError(updateError);

      const changes: AuditChangeInput[] = [
        { field: "name", oldValue: existing.name, newValue: input.name },
        { field: "slug", oldValue: existing.slug, newValue: slug },
        { field: "description", oldValue: existing.description, newValue: input.description },
      ];
      await writeAuditLog({
        actorId: profile.id,
        action: "group.updated",
        entity: "groups",
        entityId: editingId,
        changes,
      });

      revalidateGroups();
      return { ok: true, message: "Grupo atualizado." };
    }

    let slug: string;
    if (input.slug) {
      const { data: conflict, error: conflictError } = await admin
        .from("groups")
        .select("id")
        .eq("slug", input.slug)
        .maybeSingle();
      if (conflictError) return mapDatabaseError(conflictError);
      if (conflict) {
        return fail("Já existe um grupo com este slug.", "slug_taken", {
          slug: "Este slug já está em uso.",
        });
      }
      slug = input.slug;
    } else {
      slug = await generateUniqueSlug("groups", input.name);
    }

    const { data: created, error: insertError } = await admin
      .from("groups")
      .insert({ name: input.name, slug, description: input.description })
      .select("id")
      .single();
    if (insertError || !created) {
      if (insertError) return mapGroupError(insertError);
      return fail("Não foi possível criar o grupo. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "group.created",
      entity: "groups",
      entityId: created.id,
      changes: [
        { field: "name", oldValue: null, newValue: input.name },
        { field: "slug", oldValue: null, newValue: slug },
        { field: "description", oldValue: null, newValue: input.description },
      ],
    });

    revalidateGroups();
    return { ok: true, message: "Grupo criado." };
  });
}

/** Exclui um grupo somente se não houver usuários nem chaves vinculadas. */
export async function deleteGroupAction(groupId: string): Promise<ActionResult> {
  return runSuperAdminAction(async ({ profile, admin }) => {
    if (!z.uuid().safeParse(groupId).success) return fail("Grupo inválido.", "validation_error");

    const { data: group, error: fetchError } = await admin
      .from("groups")
      .select("id, name, slug, description")
      .eq("id", groupId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!group) return fail("Grupo não encontrado.");

    const [{ count: usersCount, error: usersError }, { count: keysCount, error: keysError }] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("group_id", groupId),
      admin.from("access_keys").select("id", { count: "exact", head: true }).eq("group_id", groupId),
    ]);
    if (usersError) return mapDatabaseError(usersError);
    if (keysError) return mapDatabaseError(keysError);

    const users = usersCount ?? 0;
    const keys = keysCount ?? 0;
    if (users > 0 || keys > 0) {
      return fail(
        `Grupo em uso por ${users} usuários e ${keys} chaves; não é possível excluir.`,
        "group_in_use",
      );
    }

    const { error: deleteError } = await admin.from("groups").delete().eq("id", groupId);
    if (deleteError) return mapGroupError(deleteError);

    await writeAuditLog({
      actorId: profile.id,
      action: "group.deleted",
      entity: "groups",
      entityId: groupId,
      changes: [
        { field: "name", oldValue: group.name, newValue: null },
        { field: "slug", oldValue: group.slug, newValue: null },
        { field: "description", oldValue: group.description, newValue: null },
      ],
    });

    revalidateGroups();
    return { ok: true, message: "Grupo excluído." };
  });
}

"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formBool, formString } from "@/lib/form-data";
import { removePublicImageByUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseCommaList } from "@/lib/validations/common";
import { teamMemberSchema } from "@/lib/validations/content";

function revalidateTeam() {
  revalidatePath("/admin/equipe");
  revalidatePath("/adms");
  revalidatePath("/inicio/adms");
}

export async function saveTeamMemberAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("team_members", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = teamMemberSchema.safeParse({
      id: rawId,
      name: formString(formData, "name"),
      role_title: formString(formData, "role_title"),
      bio: formString(formData, "bio"),
      initials: formString(formData, "initials"),
      photo_url: formString(formData, "photo_url"),
      github_url: formString(formData, "github_url"),
      linkedin_url: formString(formData, "linkedin_url"),
      instagram_url: formString(formData, "instagram_url"),
      display_order: formString(formData, "display_order"),
      is_active: formBool(formData, "is_active"),
      tags: formString(formData, "tags"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const { id, tags: rawTags, ...fields } = parsed.data;
    const tags = parseCommaList(rawTags, 12);
    const memberPayload = {
      name: fields.name,
      role_title: fields.role_title,
      bio: fields.bio,
      initials: fields.initials ? fields.initials.toUpperCase() : null,
      photo_url: fields.photo_url,
      github_url: fields.github_url,
      linkedin_url: fields.linkedin_url,
      instagram_url: fields.instagram_url,
      display_order: fields.display_order,
      is_active: fields.is_active,
    };

    let memberId: string;
    let oldPhotoUrl: string | null = null;

    if (id) {
      const { data: existing, error: fetchError } = await supabase
        .from("team_members")
        .select("id, photo_url")
        .eq("id", id)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Membro da equipe não encontrado ou sem permissão para editar.");
      oldPhotoUrl = existing.photo_url;

      const { data, error } = await supabase
        .from("team_members")
        .update(memberPayload)
        .eq("id", id)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Membro da equipe não encontrado ou sem permissão para editar.");
      memberId = id;
    } else {
      const { data, error } = await supabase
        .from("team_members")
        .insert({ ...memberPayload, created_by: profile.id })
        .select("id")
        .single();
      if (error) return mapDatabaseError(error);
      if (!data) return fail("Não foi possível cadastrar o membro da equipe.");
      memberId = data.id;
    }

    // Sincroniza tags em tabela filha (1FN). O service_role é usado após a
    // validação da permissão do módulo para permitir editar tags mesmo sem
    // permissão de exclusão no módulo.
    try {
      const admin = createAdminClient();
      const { error: deleteError } = await admin
        .from("team_member_tags")
        .delete()
        .eq("team_member_id", memberId);
      if (deleteError) throw deleteError;
      if (tags.length > 0) {
        const { error: insertError } = await admin
          .from("team_member_tags")
          .insert(tags.map((tag) => ({ team_member_id: memberId, tag })));
        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error("[equipe] falha ao sincronizar tags", error instanceof Error ? error.name : "erro");
      return fail("O membro foi salvo, mas não foi possível atualizar as tags. Tente salvar novamente.");
    }

    if (oldPhotoUrl && oldPhotoUrl !== fields.photo_url) {
      await removePublicImageByUrl(oldPhotoUrl);
    }

    revalidateTeam();
    return { ok: true, message: id ? "Membro da equipe atualizado." : "Membro da equipe cadastrado." };
  });
}

export async function deleteTeamMemberAction(id: string): Promise<ActionResult> {
  return runAdminAction("team_members", "delete", async ({ supabase }) => {
    if (!id) return fail("Membro inválido.");
    const { data: existing } = await supabase
      .from("team_members")
      .select("id, name, photo_url")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return fail("Membro da equipe não encontrado ou sem permissão para excluir.");

    const { data, error } = await supabase.from("team_members").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Membro da equipe não encontrado ou sem permissão para excluir.");

    if (existing.photo_url) await removePublicImageByUrl(existing.photo_url);

    revalidateTeam();
    return { ok: true, message: "Membro da equipe excluído." };
  });
}

"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formBool, formString } from "@/lib/form-data";
import { channelSchema } from "@/lib/validations/content";

export async function saveChannelAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("channels", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = channelSchema.safeParse({
      id: rawId,
      name: formString(formData, "name"),
      handle: formString(formData, "handle"),
      url: formString(formData, "url"),
      icon: formString(formData, "icon"),
      badge: formString(formData, "badge"),
      description: formString(formData, "description"),
      cta: formString(formData, "cta"),
      display_order: formString(formData, "display_order"),
      is_active: formBool(formData, "is_active"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const { id, ...fields } = parsed.data;
    if (id) {
      const { data, error } = await supabase
        .from("social_channels")
        .update(fields)
        .eq("id", id)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Canal não encontrado ou sem permissão para editar.");
    } else {
      const { error } = await supabase.from("social_channels").insert({ ...fields, created_by: profile.id });
      if (error) return mapDatabaseError(error);
    }

    revalidatePath("/admin/canais");
    revalidatePath("/", "layout");
    return { ok: true, message: id ? "Canal atualizado." : "Canal criado." };
  });
}

export async function deleteChannelAction(id: string): Promise<ActionResult> {
  return runAdminAction("channels", "delete", async ({ supabase }) => {
    if (!id) return fail("Canal inválido.");
    const { data, error } = await supabase.from("social_channels").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Canal não encontrado ou sem permissão para excluir.");
    revalidatePath("/admin/canais");
    revalidatePath("/", "layout");
    return { ok: true, message: "Canal excluído." };
  });
}

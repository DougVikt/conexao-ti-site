"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { formString } from "@/lib/form-data";
import { calendarEventSchema } from "@/lib/validations/content";

export async function saveCalendarEventAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("calendar", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = calendarEventSchema.safeParse({
      id: rawId,
      title: formString(formData, "title"),
      event_type: formString(formData, "event_type"),
      event_date: formString(formData, "event_date"),
      start_time: formString(formData, "start_time"),
      subject: formString(formData, "subject"),
      location: formString(formData, "location"),
      description: formString(formData, "description"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const { id, ...fields } = parsed.data;
    if (id) {
      const { data, error } = await supabase
        .from("calendar_events")
        .update(fields)
        .eq("id", id)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Evento não encontrado ou sem permissão para editar.");
    } else {
      const { error } = await supabase.from("calendar_events").insert({ ...fields, created_by: profile.id });
      if (error) return mapDatabaseError(error);
    }

    revalidatePath("/admin/calendario");
    revalidatePath("/inicio");
    revalidatePath("/inicio/calendario");
    return { ok: true, message: id ? "Evento atualizado." : "Evento criado." };
  });
}

export async function deleteCalendarEventAction(id: string): Promise<ActionResult> {
  return runAdminAction("calendar", "delete", async ({ supabase }) => {
    if (!id) return fail("Evento inválido.");
    const { data, error } = await supabase.from("calendar_events").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Evento não encontrado ou sem permissão para excluir.");
    revalidatePath("/admin/calendario");
    revalidatePath("/inicio");
    revalidatePath("/inicio/calendario");
    return { ok: true, message: "Evento excluído." };
  });
}

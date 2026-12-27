"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { deleteLibraryObject } from "@/lib/b2";
import { hasB2Config } from "@/lib/env";
import { formString } from "@/lib/form-data";
import { generateUniqueSlug } from "@/lib/slug";
import { libraryItemSchema } from "@/lib/validations/studies";

function revalidateLibrary() {
  revalidatePath("/admin/biblioteca");
  revalidatePath("/biblioteca");
  revalidatePath("/inicio/biblioteca");
}

export async function saveLibraryItemAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("library", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = libraryItemSchema.safeParse({
      id: rawId,
      title: formString(formData, "title"),
      slug: formString(formData, "slug"),
      description: formString(formData, "description"),
      display_order: formString(formData, "display_order"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const payload = {
      title: input.title,
      description: input.description,
      display_order: input.display_order,
    };

    if (input.id) {
      const { data: existing, error: fetchError } = await supabase
        .from("library_items")
        .select("id, slug")
        .eq("id", input.id)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Item da biblioteca não encontrado ou sem permissão para editar.");

      const slug = input.slug && input.slug !== existing.slug ? input.slug : existing.slug;
      const { data, error } = await supabase
        .from("library_items")
        .update({ ...payload, slug })
        .eq("id", input.id)
        .select("id");
      if (error) return mapDatabaseError(error, { field: "slug" });
      if (!data || data.length === 0) return fail("Item da biblioteca não encontrado ou sem permissão para editar.");
    } else {
      let slug: string;
      if (input.slug) {
        slug = input.slug;
      } else {
        try {
          slug = await generateUniqueSlug("library_items", input.title);
        } catch {
          return fail("Não foi possível salvar o item agora. Tente novamente.");
        }
      }
      const { error } = await supabase.from("library_items").insert({ ...payload, slug, created_by: profile.id });
      if (error) return mapDatabaseError(error, { field: "slug" });
    }

    revalidateLibrary();
    return { ok: true, message: input.id ? "Item atualizado." : "Item criado." };
  });
}

export async function deleteLibraryItemAction(id: string): Promise<ActionResult> {
  return runAdminAction("library", "delete", async ({ supabase }) => {
    if (!id) return fail("Item inválido.");

    const { data: existing, error: fetchError } = await supabase
      .from("library_items")
      .select("id, title")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Item da biblioteca não encontrado ou sem permissão para excluir.");

    const { data: files } = await supabase
      .from("library_files")
      .select("id, b2_object_key")
      .eq("library_item_id", id);

    const { data, error } = await supabase.from("library_items").delete().eq("id", id).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Item da biblioteca não encontrado ou sem permissão para excluir.");

    if (files && files.length > 0 && hasB2Config()) {
      for (const file of files) {
        try {
          await deleteLibraryObject(file.b2_object_key);
        } catch (err) {
          console.error("[biblioteca] falha ao remover objeto do B2", err instanceof Error ? err.name : "erro");
        }
      }
    }

    revalidateLibrary();
    return {
      ok: true,
      message:
        files && files.length > 0
          ? "Item e arquivos vinculados excluídos. Se algum objeto não pôde ser removido do B2, verifique os logs."
          : "Item excluído.",
    };
  });
}

export async function deleteLibraryFileAction(fileId: string): Promise<ActionResult> {
  return runAdminAction("library", "delete", async ({ supabase }) => {
    if (!fileId) return fail("Arquivo inválido.");

    const { data: existing, error: fetchError } = await supabase
      .from("library_files")
      .select("id, title, b2_object_key, library_item_id")
      .eq("id", fileId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing) return fail("Arquivo não encontrado ou sem permissão para excluir.");

    const { data, error } = await supabase.from("library_files").delete().eq("id", fileId).select("id");
    if (error) return mapDatabaseError(error);
    if (!data || data.length === 0) return fail("Arquivo não encontrado ou sem permissão para excluir.");

    if (hasB2Config() && existing.b2_object_key) {
      try {
        await deleteLibraryObject(existing.b2_object_key);
      } catch (err) {
        console.error("[biblioteca] falha ao remover objeto do B2", err instanceof Error ? err.name : "erro");
      }
    }

    revalidatePath("/admin/biblioteca");
    revalidatePath("/inicio/biblioteca");
    return { ok: true, message: "Arquivo excluído." };
  });
}

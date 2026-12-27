"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog } from "@/lib/audit";
import { formString } from "@/lib/form-data";
import { sanitizeHtml, htmlToPlainText } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug";
import { removePublicImageByUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { postSchema } from "@/lib/validations/content";

export async function savePostAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("posts", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = postSchema.safeParse({
      id: rawId,
      title: formString(formData, "title"),
      excerpt: formString(formData, "excerpt"),
      content: formString(formData, "content"),
      cover_image_url: formString(formData, "cover_image_url"),
      status: formString(formData, "status"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const sanitizedContent = sanitizeHtml(parsed.data.content);
    if (htmlToPlainText(sanitizedContent).length < 10) {
      return fail("O conteúdo do post é inválido.", "validation_error", {
        content: "Escreva o conteúdo do post (mínimo de 10 caracteres de texto).",
      });
    }

    const excerpt =
      parsed.data.excerpt && parsed.data.excerpt.length > 0
        ? htmlToPlainText(sanitizeHtml(parsed.data.excerpt)).slice(0, 300)
        : null;

    const nowIso = new Date().toISOString();

    if (parsed.data.id) {
      const { data: existing, error: fetchError } = await supabase
        .from("posts")
        .select("id, slug, cover_image_url, published_at, author_id")
        .eq("id", parsed.data.id)
        .is("deleted_at", null)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Post não encontrado ou sem permissão para editar.");

      const publishedAt =
        parsed.data.status === "publicado" ? existing.published_at ?? nowIso : null;

      const { data, error } = await supabase
        .from("posts")
        .update({
          title: parsed.data.title,
          excerpt,
          content: sanitizedContent,
          cover_image_url: parsed.data.cover_image_url,
          published_at: publishedAt,
        })
        .eq("id", parsed.data.id)
        .is("deleted_at", null)
        .select("id");
      if (error) return mapDatabaseError(error);
      if (!data || data.length === 0) return fail("Post não encontrado ou sem permissão para editar.");

      if (existing.cover_image_url && existing.cover_image_url !== parsed.data.cover_image_url) {
        await removePublicImageByUrl(existing.cover_image_url);
      }
    } else {
      let slug: string;
      try {
        slug = await generateUniqueSlug("posts", parsed.data.title);
      } catch {
        return fail("Não foi possível salvar o post agora. Tente novamente.");
      }

      const { error } = await supabase.from("posts").insert({
        title: parsed.data.title,
        slug,
        excerpt,
        content: sanitizedContent,
        cover_image_url: parsed.data.cover_image_url,
        published_at: parsed.data.status === "publicado" ? nowIso : null,
        author_id: profile.id,
      });
      if (error) return mapDatabaseError(error);
    }

    revalidatePath("/admin/posts");
    revalidatePath("/");
    revalidatePath("/inicio");
    return {
      ok: true,
      message: parsed.data.id
        ? "Post atualizado."
        : parsed.data.status === "publicado"
          ? "Post publicado."
          : "Rascunho salvo.",
    };
  });
}

/** Exclusão lógica (soft delete) via service_role após validar permissão. */
export async function softDeletePostAction(id: string): Promise<ActionResult> {
  return runAdminAction("posts", "delete", async ({ profile, supabase }) => {
    if (!z.uuid().safeParse(id).success) return fail("Post inválido.", "validation_error");

    const { data: existing, error: fetchError } = await supabase
      .from("posts")
      .select("id, title, deleted_at")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing || existing.deleted_at) {
      return fail("Post não encontrado ou já excluído.");
    }

    const nowIso = new Date().toISOString();
    try {
      const admin = createAdminClient();
      const { error } = await admin
        .from("posts")
        .update({ deleted_at: nowIso })
        .eq("id", id)
        .is("deleted_at", null);
      if (error) {
        console.error("[posts] falha no soft delete", error.code ?? "unknown");
        return fail("Não foi possível excluir o post agora. Tente novamente.");
      }
    } catch {
      return fail("Não foi possível excluir o post agora. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "post.soft_deleted",
      entity: "posts",
      entityId: id,
      changes: [
        { field: "deleted_at", oldValue: null, newValue: nowIso },
        { field: "title", oldValue: existing.title, newValue: null },
      ],
    });

    revalidatePath("/admin/posts");
    revalidatePath("/");
    revalidatePath("/inicio");
    return { ok: true, message: "Post excluído (exclusão lógica). A vaga foi liberada." };
  });
}

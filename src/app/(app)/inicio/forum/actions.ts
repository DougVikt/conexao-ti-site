"use server";

import { revalidatePath } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { mapDatabaseError, runAsActiveProfile, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog, type AuditChangeInput } from "@/lib/audit";
import { isUuid } from "@/lib/data/forum";
import { FORUM_BASE, parseForumTags } from "@/lib/forum";
import { formString } from "@/lib/form-data";
import { createClient } from "@/lib/supabase/server";
import {
  forumEditPostSchema,
  forumModerationSchema,
  forumProfileSchema,
  forumReplySchema,
  forumReportSchema,
  forumTopicSchema,
} from "@/lib/validations/forum";

function revalidateForumViews() {
  revalidatePath("/inicio/forum", "layout");
  revalidatePath("/admin/forum", "layout");
}

/* ============================================================
   Publicação
   ============================================================ */

/** Cria um tópico + primeira mensagem via RPC (valida limites e rate limit). */
export async function createForumTopicAction(
  _prev: ActionResult<{ topicId: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ topicId: string }>> {
  return runAsActiveProfile<{ topicId: string }>(async () => {
    const parsed = forumTopicSchema.safeParse({
      category_id: formString(formData, "category_id"),
      title: formString(formData, "title"),
      type: formString(formData, "type"),
      tags: parseForumTags(formString(formData, "tags")),
      body: formString(formData, "body"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_create_topic", {
      p_category_id: input.category_id,
      p_title: input.title,
      p_body: input.body,
      p_type: input.type,
      p_tags: input.tags,
    });
    if (error) return mapDatabaseError(error);
    if (!data) return fail("Não foi possível criar o tópico. Tente novamente.");

    revalidateForumViews();
    return {
      ok: true,
      message: "Tópico publicado.",
      data: { topicId: data },
    };
  });
}

/** Responde a um tópico (opcionalmente citando uma mensagem do mesmo tópico). */
export async function createForumReplyAction(
  _prev: ActionResult<{ postId: string; topicId: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ postId: string; topicId: string }>> {
  return runAsActiveProfile<{ postId: string; topicId: string }>(async () => {
    const parsed = forumReplySchema.safeParse({
      topic_id: formString(formData, "topic_id"),
      reply_to: formString(formData, "reply_to"),
      body: formString(formData, "body"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_create_reply", {
      p_topic_id: input.topic_id,
      p_body: input.body,
      p_reply_to: input.reply_to ?? null,
    });
    if (error) return mapDatabaseError(error);
    if (!data) return fail("Não foi possível enviar a resposta. Tente novamente.");

    revalidateForumViews();
    return {
      ok: true,
      message: "Resposta publicada.",
      data: { postId: data, topicId: input.topic_id },
    };
  });
}

/** Edita uma mensagem (autor em até 24 h ou staff com permissão update). */
export async function editForumPostAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async () => {
    const parsed = forumEditPostSchema.safeParse({
      post_id: formString(formData, "post_id"),
      title: formString(formData, "title"),
      body: formString(formData, "body"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;
    const supabase = await createClient();
    const { error } = await supabase.rpc("forum_edit_post", {
      p_post_id: input.post_id,
      p_body: input.body,
      p_title: input.title,
    });
    if (error) return mapDatabaseError(error);

    revalidateForumViews();
    return { ok: true, message: "Mensagem editada." };
  });
}

/* ============================================================
   Curtidas, favoritos, acompanhamento e notificações
   ============================================================ */

export async function toggleForumReactionAction(
  topicId: string,
): Promise<ActionResult<{ active: boolean; likes: number }>> {
  return runAsActiveProfile<{ active: boolean; likes: number }>(async (profile) => {
    if (!isUuid(topicId)) return fail("Tópico inválido.", "validation_error");
    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("forum_reactions")
      .select("topic_id")
      .eq("topic_id", topicId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (existingError) return mapDatabaseError(existingError);

    let active: boolean;
    if (existing) {
      const { error } = await supabase
        .from("forum_reactions")
        .delete()
        .eq("topic_id", topicId)
        .eq("profile_id", profile.id);
      if (error) return mapDatabaseError(error);
      active = false;
    } else {
      const { error } = await supabase
        .from("forum_reactions")
        .insert({ topic_id: topicId, profile_id: profile.id });
      if (error && error.code !== "23505") return mapDatabaseError(error);
      active = true;
    }

    const { count } = await supabase
      .from("forum_reactions")
      .select("topic_id", { count: "exact", head: true })
      .eq("topic_id", topicId);
    return {
      ok: true,
      data: { active, likes: count ?? 0 },
    };
  });
}

export async function toggleForumBookmarkAction(topicId: string): Promise<ActionResult<{ active: boolean }>> {
  return runAsActiveProfile<{ active: boolean }>(async (profile) => {
    if (!isUuid(topicId)) return fail("Tópico inválido.", "validation_error");
    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("forum_bookmarks")
      .select("topic_id")
      .eq("topic_id", topicId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (existingError) return mapDatabaseError(existingError);

    if (existing) {
      const { error } = await supabase
        .from("forum_bookmarks")
        .delete()
        .eq("topic_id", topicId)
        .eq("profile_id", profile.id);
      if (error) return mapDatabaseError(error);
      revalidatePath(`${FORUM_BASE}/pesquisa`);
      return { ok: true, data: { active: false } };
    }

    const { error } = await supabase.from("forum_bookmarks").insert({ topic_id: topicId, profile_id: profile.id });
    if (error && error.code !== "23505") return mapDatabaseError(error);
    revalidatePath(`${FORUM_BASE}/pesquisa`);
    return { ok: true, data: { active: true } };
  });
}

export async function toggleForumSubscriptionAction(topicId: string): Promise<ActionResult<{ active: boolean }>> {
  return runAsActiveProfile<{ active: boolean }>(async (profile) => {
    if (!isUuid(topicId)) return fail("Tópico inválido.", "validation_error");
    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("forum_subscriptions")
      .select("topic_id")
      .eq("topic_id", topicId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (existingError) return mapDatabaseError(existingError);

    if (existing) {
      const { error } = await supabase
        .from("forum_subscriptions")
        .delete()
        .eq("topic_id", topicId)
        .eq("profile_id", profile.id);
      if (error) return mapDatabaseError(error);
      revalidatePath(`${FORUM_BASE}/pesquisa`);
      return { ok: true, data: { active: false } };
    }

    const { error } = await supabase
      .from("forum_subscriptions")
      .insert({ topic_id: topicId, profile_id: profile.id });
    if (error && error.code !== "23505") return mapDatabaseError(error);
    revalidatePath(`${FORUM_BASE}/pesquisa`);
    return { ok: true, data: { active: true } };
  });
}

/** Marca uma notificação (ou todas, quando notificationId é omitido) como lida. */
export async function markForumNotificationsReadAction(notificationId?: string): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    if (notificationId !== undefined && !isUuid(notificationId)) {
      return fail("Notificação inválida.", "validation_error");
    }
    const supabase = await createClient();
    let query = supabase
      .from("forum_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("profile_id", profile.id)
      .is("read_at", null);
    if (notificationId) query = query.eq("id", notificationId);
    const { error } = await query.select("id");
    if (error) return mapDatabaseError(error);
    revalidatePath(`${FORUM_BASE}/notificacoes`);
    revalidatePath(FORUM_BASE, "layout");
    return { ok: true, message: notificationId ? "Notificação marcada como lida." : "Notificações marcadas como lidas." };
  });
}

/* ============================================================
   Perfil do fórum e denúncias
   ============================================================ */

export async function saveForumProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = forumProfileSchema.safeParse({
      bio: formString(formData, "bio"),
      signature: formString(formData, "signature"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("forum_profiles")
      .select("profile_id")
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (existingError) return mapDatabaseError(existingError);

    if (existing) {
      const { error } = await supabase
        .from("forum_profiles")
        .update({ bio: parsed.data.bio, signature: parsed.data.signature })
        .eq("profile_id", profile.id);
      if (error) return mapDatabaseError(error);
    } else {
      const { error } = await supabase.from("forum_profiles").insert({
        profile_id: profile.id,
        bio: parsed.data.bio,
        signature: parsed.data.signature,
      });
      if (error) return mapDatabaseError(error);
    }

    revalidateForumViews();
    return { ok: true, message: "Perfil do fórum salvo." };
  });
}

export async function reportForumPostAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async () => {
    const parsed = forumReportSchema.safeParse({
      post_id: formString(formData, "post_id"),
      reason: formString(formData, "reason"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("forum_report_post", {
      p_post_id: parsed.data.post_id,
      p_reason: parsed.data.reason,
    });
    if (error) return mapDatabaseError(error);
    if (!data) return fail("Não foi possível enviar a denúncia. Tente novamente.");

    revalidatePath("/admin/forum", "layout");
    return { ok: true, message: "Denúncia enviada. A equipe vai analisar." };
  });
}

/* ============================================================
   Moderação (staff do fórum)
   ============================================================ */

/** Marca/desmarca o tópico como resolvido (autor ou staff com update). */
export async function setForumTopicSolvedAction(topicId: string, solved: boolean): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    if (!isUuid(topicId)) return fail("Tópico inválido.", "validation_error");
    const supabase = await createClient();
    const { data: topic, error: fetchError } = await supabase
      .from("forum_topics")
      .select("id, is_solved, title")
      .eq("id", topicId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!topic) return fail("Tópico não encontrado ou indisponível.");

    const nextSolved = Boolean(solved);
    const { error } = await supabase.rpc("forum_set_topic_solved", {
      p_topic_id: topicId,
      p_solved: nextSolved,
    });
    if (error) return mapDatabaseError(error);

    if (topic.is_solved !== nextSolved) {
      await writeAuditLog({
        actorId: profile.id,
        action: "forum_topic.moderated",
        entity: "forum_topics",
        entityId: topicId,
        changes: [{ field: "is_solved", oldValue: topic.is_solved, newValue: nextSolved }],
      });
    }

    revalidateForumViews();
    return {
      ok: true,
      message: nextSolved ? "Tópico marcado como resolvido." : "Tópico desmarcado como resolvido.",
    };
  });
}

/** Modera o tópico (permissão update): fixar, fechar, ocultar, anúncio, mover. */
export async function moderateForumTopicAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = forumModerationSchema.safeParse({
      topic_id: formString(formData, "topic_id"),
      action: formString(formData, "action"),
      value: formString(formData, "value"),
    });
    if (!parsed.success) return zodResult(parsed.error);
    const input = parsed.data;

    const supabase = await createClient();
    const { data: topic, error: fetchError } = await supabase
      .from("forum_topics")
      .select("id, category_id, title, is_pinned, is_locked, is_hidden, is_announcement, is_solved")
      .eq("id", input.topic_id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!topic) return fail("Tópico não encontrado ou sem permissão para moderar.");

    const categories = await supabase.from("forum_categories").select("id, name, slug");
    const categoryName = (id: string | null | undefined) =>
      id ? (categories.data ?? []).find((category) => category.id === id)?.name ?? id : "—";

    const rpcValue =
      input.action === "move" || input.action === "set_solved" ? (input.value ?? null) : null;
    const { error } = await supabase.rpc("forum_moderate_topic", {
      p_topic_id: input.topic_id,
      p_action: input.action,
      p_value: rpcValue,
    });
    if (error) return mapDatabaseError(error);

    let message = "Tópico moderado.";
    let auditAction = "forum_topic.moderated";
    let changes: AuditChangeInput[] = [];

    if (input.action === "toggle_pinned") {
      const next = !topic.is_pinned;
      changes = [{ field: "is_pinned", oldValue: topic.is_pinned, newValue: next }];
      message = next ? "Tópico fixado." : "Tópico desfixado.";
    } else if (input.action === "toggle_locked") {
      const next = !topic.is_locked;
      changes = [{ field: "is_locked", oldValue: topic.is_locked, newValue: next }];
      message = next ? "Tópico fechado para novas respostas." : "Tópico reaberto.";
    } else if (input.action === "toggle_hidden") {
      const next = !topic.is_hidden;
      changes = [{ field: "is_hidden", oldValue: topic.is_hidden, newValue: next }];
      message = next ? "Tópico ocultado." : "Tópico reexibido.";
    } else if (input.action === "toggle_announcement") {
      const next = !topic.is_announcement;
      changes = [{ field: "is_announcement", oldValue: topic.is_announcement, newValue: next }];
      message = next ? "Tópico marcado como anúncio." : "Anúncio removido.";
    } else if (input.action === "move") {
      const destinationId = input.value ?? null;
      auditAction = "forum_topic.moved";
      changes = [
        {
          field: "category",
          oldValue: categoryName(topic.category_id),
          newValue: categoryName(destinationId),
        },
      ];
      message = "Tópico movido.";
    } else if (input.action === "set_solved") {
      const next = input.value === "true";
      changes = [{ field: "is_solved", oldValue: topic.is_solved, newValue: next }];
      message = next ? "Tópico marcado como resolvido." : "Tópico desmarcado como resolvido.";
    }

    if (changes.length > 0) {
      await writeAuditLog({
        actorId: profile.id,
        action: auditAction,
        entity: "forum_topics",
        entityId: input.topic_id,
        changes,
      });
    }

    revalidateForumViews();
    return { ok: true, message };
  });
}

/** Oculta/reexibe uma mensagem (permissão update; 1ª mensagem é protegida). */
export async function moderateForumPostAction(
  postId: string,
  action: "toggle_hidden" = "toggle_hidden",
): Promise<ActionResult<{ hidden: boolean }>> {
  return runAsActiveProfile<{ hidden: boolean }>(async (profile) => {
    if (!isUuid(postId)) return fail("Mensagem inválida.", "validation_error");
    const supabase = await createClient();
    const { data: post, error: fetchError } = await supabase
      .from("forum_posts")
      .select("id, topic_id, is_hidden, body")
      .eq("id", postId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!post) return fail("Mensagem não encontrada ou indisponível.");

    const { error } = await supabase.rpc("forum_moderate_post", {
      p_post_id: postId,
      p_action: action,
    });
    if (error) return mapDatabaseError(error);

    const nextHidden = !post.is_hidden;
    await writeAuditLog({
      actorId: profile.id,
      action: "forum_post.moderated",
      entity: "forum_posts",
      entityId: postId,
      changes: [{ field: "is_hidden", oldValue: post.is_hidden, newValue: nextHidden }],
    });

    revalidateForumViews();
    return {
      ok: true,
      message: nextHidden ? "Mensagem ocultada." : "Mensagem reexibida.",
      data: { hidden: nextHidden },
    };
  });
}

/** Exclui definitivamente uma mensagem (permissão delete). */
export async function deleteForumPostAction(postId: string): Promise<ActionResult<{ topicId: string | null }>> {
  return runAsActiveProfile<{ topicId: string | null }>(async (profile) => {
    if (!isUuid(postId)) return fail("Mensagem inválida.", "validation_error");
    const supabase = await createClient();
    const { data: post, error: fetchError } = await supabase
      .from("forum_posts")
      .select("id, topic_id, author_id, body, is_hidden")
      .eq("id", postId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!post) return fail("Mensagem não encontrada ou já excluída.");

    const { data: topicId, error } = await supabase.rpc("forum_delete_post", { p_post_id: postId });
    if (error) return mapDatabaseError(error);

    await writeAuditLog({
      actorId: profile.id,
      action: "forum_post.deleted",
      entity: "forum_posts",
      entityId: postId,
      changes: [
        { field: "topic_id", oldValue: post.topic_id, newValue: null },
        { field: "author_id", oldValue: post.author_id, newValue: null },
        { field: "body", oldValue: post.body.slice(0, 200), newValue: null },
      ],
    });

    revalidateForumViews();
    return {
      ok: true,
      message: "Mensagem excluída definitivamente.",
      data: { topicId: topicId ?? post.topic_id },
    };
  });
}

/** Exclui definitivamente um tópico inteiro (permissão delete). */
export async function deleteForumTopicAction(
  topicId: string,
): Promise<ActionResult<{ categorySlug: string | null }>> {
  return runAsActiveProfile<{ categorySlug: string | null }>(async (profile) => {
    if (!isUuid(topicId)) return fail("Tópico inválido.", "validation_error");
    const supabase = await createClient();
    const { data: topic, error: fetchError } = await supabase
      .from("forum_topics")
      .select("id, category_id, author_id, title")
      .eq("id", topicId)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!topic) return fail("Tópico não encontrado ou já excluído.");

    const { data: category } = await supabase
      .from("forum_categories")
      .select("slug")
      .eq("id", topic.category_id)
      .maybeSingle();

    const { error } = await supabase.rpc("forum_delete_topic", { p_topic_id: topicId });
    if (error) return mapDatabaseError(error);

    await writeAuditLog({
      actorId: profile.id,
      action: "forum_topic.deleted",
      entity: "forum_topics",
      entityId: topicId,
      changes: [
        { field: "title", oldValue: topic.title, newValue: null },
        { field: "category_id", oldValue: topic.category_id, newValue: null },
        { field: "author_id", oldValue: topic.author_id, newValue: null },
      ],
    });

    revalidateForumViews();
    return {
      ok: true,
      message: "Tópico excluído definitivamente.",
      data: { categorySlug: category?.slug ?? null },
    };
  });
}

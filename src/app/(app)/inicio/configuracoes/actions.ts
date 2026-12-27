"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { mapDatabaseError, runAsActiveProfile, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog } from "@/lib/audit";
import { formString } from "@/lib/form-data";
import { validateGithubRepo } from "@/lib/github";
import { generateUniqueSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { updateAvatarSchema, updateNameSchema, projectUserSchema } from "@/lib/validations/profile";
import { MAX_USER_PROJECTS } from "@/lib/data/member";

/* -------------------------------------------------------------------------- */
/* Perfil                                                                     */
/* -------------------------------------------------------------------------- */

export async function updateNameAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = updateNameSchema.safeParse({ full_name: formString(formData, "full_name") });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: parsed.data.full_name })
      .eq("id", profile.id);
    if (error) return mapDatabaseError(error, { field: "full_name" });

    revalidatePath("/(app)", "layout");
    revalidatePath("/inicio");
    revalidatePath("/inicio/configuracoes");
    return { ok: true, message: "Dados pessoais salvos." };
  });
}

export async function updateAvatarAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = updateAvatarSchema.safeParse({ avatar_id: formString(formData, "avatar_id") });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { data: avatar } = await supabase
      .from("profile_avatars")
      .select("id")
      .eq("id", parsed.data.avatar_id)
      .eq("is_active", true)
      .maybeSingle();
    if (!avatar) {
      return fail("Escolha um avatar disponível.", "validation_error", {
        avatar_id: "Avatar inválido ou indisponível.",
      });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ avatar_id: avatar.id })
      .eq("id", profile.id);
    if (error) return mapDatabaseError(error, { field: "avatar_id" });

    revalidatePath("/(app)", "layout");
    revalidatePath("/inicio");
    revalidatePath("/inicio/configuracoes");
    return { ok: true, message: "Avatar atualizado." };
  });
}

/* -------------------------------------------------------------------------- */
/* Meus projetos                                                              */
/* -------------------------------------------------------------------------- */

interface ProjectFields {
  title: string;
  description: string | null;
  repo_url: string;
  github_repo_id: number;
  status: "em_andamento" | "concluido";
}

async function resolveProjectFields(
  input: z.infer<typeof projectUserSchema>,
): Promise<{ ok: true; fields: ProjectFields } | { ok: false; result: ActionResult<never> }> {
  const repo = await validateGithubRepo(input.repo_url);
  if (!repo.ok) {
    return {
      ok: false,
      result: fail(repo.message, repo.code, { repo_url: repo.message }),
    };
  }
  return {
    ok: true,
    fields: {
      title: input.title,
      description: input.description,
      repo_url: repo.repoUrl,
      github_repo_id: repo.githubRepoId,
      status: input.status,
    },
  };
}

export async function createOwnProjectAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const parsed = projectUserSchema.safeParse({
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      repo_url: formString(formData, "repo_url"),
      status: formString(formData, "status"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();

    if (profile.profileType === "user") {
      const { count } = await supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("author_id", profile.id)
        .is("deleted_at", null);
      if ((count ?? 0) >= MAX_USER_PROJECTS) {
        return fail("Limite de 5 projetos atingido. Remova um projeto antigo para adicionar outro.", "project_limit", {
          title: "Limite de 5 projetos atingido. Remova um projeto antigo para adicionar outro.",
        });
      }
    }

    const resolved = await resolveProjectFields(parsed.data);
    if (!resolved.ok) return resolved.result;

    const { data: duplicate } = await supabase
      .from("projects")
      .select("id")
      .eq("github_repo_id", resolved.fields.github_repo_id)
      .maybeSingle();
    if (duplicate) {
      // Pode ser projeto do próprio usuário já removido (soft delete) ou de outro autor.
      return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
        repo_url: "Este repositório já está cadastrado na comunidade.",
      });
    }

    let slug: string;
    try {
      slug = await generateUniqueSlug("projects", resolved.fields.title);
    } catch {
      return fail("Não foi possível salvar o projeto agora. Tente novamente.");
    }

    const { error } = await supabase.from("projects").insert({
      title: resolved.fields.title,
      slug,
      description: resolved.fields.description,
      repo_url: resolved.fields.repo_url,
      github_repo_id: resolved.fields.github_repo_id,
      status: resolved.fields.status,
      author_id: profile.id,
    });
    if (error) {
      if (error.code === "23505") {
        return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
          repo_url: "Este repositório já está cadastrado na comunidade.",
        });
      }
      return mapDatabaseError(error, { field: "repo_url" });
    }

    revalidatePath("/inicio");
    revalidatePath("/inicio/configuracoes");
    revalidatePath("/inicio/projetos-comunidade");
    revalidatePath("/projetos");
    return { ok: true, message: "Projeto adicionado com sucesso." };
  });
}

export async function updateOwnProjectAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    const id = formString(formData, "id");
    if (!z.uuid().safeParse(id).success) {
      return fail("Projeto inválido.", "validation_error", { form: "Projeto inválido." });
    }

    const parsed = projectUserSchema.safeParse({
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      repo_url: formString(formData, "repo_url"),
      status: formString(formData, "status"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("projects")
      .select("id, author_id, deleted_at")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!existing || existing.author_id !== profile.id) {
      return fail("Projeto não encontrado ou você não tem permissão para editá-lo.", "not_found");
    }

    const resolved = await resolveProjectFields(parsed.data);
    if (!resolved.ok) return resolved.result;

    if (resolved.fields.github_repo_id !== undefined) {
      const { data: duplicate } = await supabase
        .from("projects")
        .select("id")
        .eq("github_repo_id", resolved.fields.github_repo_id)
        .neq("id", id)
        .maybeSingle();
      if (duplicate) {
        return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
          repo_url: "Este repositório já está cadastrado na comunidade.",
        });
      }
    }

    const { error } = await supabase
      .from("projects")
      .update({
        title: resolved.fields.title,
        description: resolved.fields.description,
        repo_url: resolved.fields.repo_url,
        github_repo_id: resolved.fields.github_repo_id,
        status: resolved.fields.status,
      })
      .eq("id", id)
      .eq("author_id", profile.id)
      .is("deleted_at", null);
    if (error) return mapDatabaseError(error, { field: "repo_url" });

    revalidatePath("/inicio");
    revalidatePath("/inicio/configuracoes");
    revalidatePath("/inicio/projetos-comunidade");
    revalidatePath("/projetos");
    return { ok: true, message: "Projeto atualizado." };
  });
}

/** Soft delete do próprio projeto (service_role após validar autoria). */
export async function deleteOwnProjectAction(projectId: string): Promise<ActionResult> {
  return runAsActiveProfile(async (profile) => {
    if (!z.uuid().safeParse(projectId).success) return fail("Projeto inválido.", "validation_error");

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("projects")
      .select("id, title, author_id")
      .eq("id", projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!existing || existing.author_id !== profile.id) {
      return fail("Projeto não encontrado ou você não tem permissão para removê-lo.", "not_found");
    }

    try {
      const admin = createAdminClient();
      const { error } = await admin
        .from("projects")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", projectId)
        .eq("author_id", profile.id)
        .is("deleted_at", null);
      if (error) {
        console.error("[projetos] falha no soft delete", error.code ?? "unknown");
        return fail("Não foi possível remover o projeto agora. Tente novamente.");
      }
    } catch {
      return fail("Não foi possível remover o projeto agora. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "project.soft_deleted",
      entity: "projects",
      entityId: projectId,
      changes: [{ field: "deleted_at", oldValue: null, newValue: "agora" }],
    });

    revalidatePath("/inicio");
    revalidatePath("/inicio/configuracoes");
    revalidatePath("/inicio/projetos-comunidade");
    revalidatePath("/projetos");
    return { ok: true, message: "Projeto removido. A vaga foi liberada." };
  });
}

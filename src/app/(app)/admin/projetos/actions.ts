"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { runAdminAction } from "@/lib/actions/admin";
import { mapDatabaseError, zodResult } from "@/lib/actions/helpers";
import { writeAuditLog } from "@/lib/audit";
import { formString } from "@/lib/form-data";
import { validateGithubRepo } from "@/lib/github";
import { generateUniqueSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { projectAdminSchema } from "@/lib/validations/profile";

function revalidateProjects() {
  revalidatePath("/admin/projetos");
  revalidatePath("/inicio");
  revalidatePath("/inicio/projetos-comunidade");
  revalidatePath("/inicio/configuracoes");
  revalidatePath("/projetos");
}

export async function saveProjectAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = formString(formData, "id").trim();
  return runAdminAction("projects", rawId ? "update" : "create", async ({ profile, supabase }) => {
    const parsed = projectAdminSchema.safeParse({
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      repo_url: formString(formData, "repo_url"),
      status: formString(formData, "status"),
    });
    if (!parsed.success) return zodResult(parsed.error);

    const input = parsed.data;

    if (rawId) {
      if (!z.uuid().safeParse(rawId).success) return fail("Projeto inválido.", "validation_error");
      const { data: existing, error: fetchError } = await supabase
        .from("projects")
        .select("id, title, repo_url, github_repo_id, status, deleted_at")
        .eq("id", rawId)
        .is("deleted_at", null)
        .maybeSingle();
      if (fetchError) return mapDatabaseError(fetchError);
      if (!existing) return fail("Projeto não encontrado ou sem permissão para editar.");

      let repoUrl = existing.repo_url;
      let githubRepoId = existing.github_repo_id;
      const repoChanged = input.repo_url.trim().replace(/\/+$/, "").replace(/\.git$/i, "").toLowerCase() !==
        existing.repo_url.trim().replace(/\/+$/, "").replace(/\.git$/i, "").toLowerCase();

      if (repoChanged) {
        const repo = await validateGithubRepo(input.repo_url);
        if (!repo.ok) return fail(repo.message, repo.code, { repo_url: repo.message });
        repoUrl = repo.repoUrl;
        githubRepoId = repo.githubRepoId;

        const { data: duplicate } = await supabase
          .from("projects")
          .select("id")
          .eq("github_repo_id", githubRepoId)
          .neq("id", rawId)
          .maybeSingle();
        if (duplicate) {
          return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
            repo_url: "Este repositório já está cadastrado na comunidade.",
          });
        }
      }

      const { data, error } = await supabase
        .from("projects")
        .update({
          title: input.title,
          description: input.description,
          repo_url: repoUrl,
          github_repo_id: githubRepoId,
          status: input.status,
        })
        .eq("id", rawId)
        .is("deleted_at", null)
        .select("id");
      if (error) return mapDatabaseError(error, { field: "repo_url" });
      if (!data || data.length === 0) return fail("Projeto não encontrado ou sem permissão para editar.");
    } else {
      const repo = await validateGithubRepo(input.repo_url);
      if (!repo.ok) return fail(repo.message, repo.code, { repo_url: repo.message });

      const { data: duplicate } = await supabase
        .from("projects")
        .select("id")
        .eq("github_repo_id", repo.githubRepoId)
        .maybeSingle();
      if (duplicate) {
        return fail("Este repositório já está cadastrado na comunidade.", "repo_taken", {
          repo_url: "Este repositório já está cadastrado na comunidade.",
        });
      }

      let slug: string;
      try {
        slug = await generateUniqueSlug("projects", input.title);
      } catch {
        return fail("Não foi possível salvar o projeto agora. Tente novamente.");
      }

      const { error } = await supabase.from("projects").insert({
        title: input.title,
        slug,
        description: input.description,
        repo_url: repo.repoUrl,
        github_repo_id: repo.githubRepoId,
        status: input.status,
        author_id: profile.id,
      });
      if (error) return mapDatabaseError(error, { field: "repo_url" });
    }

    revalidateProjects();
    return { ok: true, message: rawId ? "Projeto atualizado." : "Projeto cadastrado." };
  });
}

export async function softDeleteProjectAction(id: string): Promise<ActionResult> {
  return runAdminAction("projects", "delete", async ({ profile, supabase }) => {
    if (!z.uuid().safeParse(id).success) return fail("Projeto inválido.", "validation_error");

    const { data: existing, error: fetchError } = await supabase
      .from("projects")
      .select("id, title, deleted_at")
      .eq("id", id)
      .maybeSingle();
    if (fetchError) return mapDatabaseError(fetchError);
    if (!existing || existing.deleted_at) return fail("Projeto não encontrado ou já excluído.");

    const nowIso = new Date().toISOString();
    try {
      const admin = createAdminClient();
      const { error } = await admin
        .from("projects")
        .update({ deleted_at: nowIso })
        .eq("id", id)
        .is("deleted_at", null);
      if (error) {
        console.error("[projetos] falha no soft delete", error.code ?? "unknown");
        return fail("Não foi possível excluir o projeto agora. Tente novamente.");
      }
    } catch {
      return fail("Não foi possível excluir o projeto agora. Tente novamente.");
    }

    await writeAuditLog({
      actorId: profile.id,
      action: "project.soft_deleted",
      entity: "projects",
      entityId: id,
      changes: [
        { field: "deleted_at", oldValue: null, newValue: nowIso },
        { field: "title", oldValue: existing.title, newValue: null },
      ],
    });

    revalidateProjects();
    return { ok: true, message: "Projeto excluído (exclusão lógica). A vaga foi liberada." };
  });
}

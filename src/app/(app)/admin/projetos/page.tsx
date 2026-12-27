import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { ProjectsManager, type AdminProjectRow } from "@/components/admin/projects-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { projectCoverUrl } from "@/lib/github";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";
import type { ProjectStatus } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Projetos — Admin Conexão TI" };

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "em_andamento", label: "Em andamento" },
  { key: "concluido", label: "Concluídos" },
  { key: "arquivado", label: "Arquivados" },
  { key: "excluidos", label: "Excluídos" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function AdminProjetosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("projects", "/admin/projetos");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const rawStatus = first(params.status);
  const filter: FilterKey = FILTERS.some((item) => item.key === rawStatus) ? (rawStatus as FilterKey) : "todos";
  const initialCreateOpen = first(params.novo) === "1";

  const { data } = await ctx.supabase
    .from("projects")
    .select("id, title, slug, description, repo_url, github_repo_id, status, deleted_at, created_at")
    .order("created_at", { ascending: false });

  const all: AdminProjectRow[] = (data ?? []).map((row) => ({
    ...row,
    status: row.status as ProjectStatus,
    cover_url: projectCoverUrl(row.repo_url),
  }));

  const counts: Record<FilterKey, number> = {
    todos: all.filter((item) => !item.deleted_at).length,
    em_andamento: all.filter((item) => !item.deleted_at && item.status === "em_andamento").length,
    concluido: all.filter((item) => !item.deleted_at && item.status === "concluido").length,
    arquivado: all.filter((item) => !item.deleted_at && item.status === "arquivado").length,
    excluidos: all.filter((item) => Boolean(item.deleted_at)).length,
  };

  const projects = all.filter((item) => {
    if (filter === "excluidos") return Boolean(item.deleted_at);
    if (item.deleted_at) return false;
    if (filter === "todos") return true;
    return item.status === filter;
  });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Conteúdo"
        title="Projetos"
        description="Projetos da comunidade com repositório público validado pela API do GitHub. A capa vem do Open Graph do GitHub e não há upload de imagem nem fila de aprovação."
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar projetos">
        {FILTERS.map((item) => (
          <AdminFilterLink
            key={item.key}
            href={withQuery("/admin/projetos", { status: item.key === "todos" ? null : item.key })}
            active={filter === item.key}
          >
            {item.label} ({counts[item.key]})
          </AdminFilterLink>
        ))}
      </nav>

      <ProjectsManager
        projects={projects}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "projects", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "projects", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "projects", "delete")}
        initialCreateOpen={initialCreateOpen}
        filter={filter}
      />
    </div>
  );
}

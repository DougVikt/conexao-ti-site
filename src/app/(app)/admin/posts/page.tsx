import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { PostsManager, type AdminPostRow } from "@/components/admin/posts-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Posts — Admin Conexão TI" };

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "publicado", label: "Publicados" },
  { key: "rascunho", label: "Rascunhos" },
  { key: "excluidos", label: "Excluídos" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("posts", "/admin/posts");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const rawStatus = first(params.status);
  const filter: FilterKey = FILTERS.some((item) => item.key === rawStatus) ? (rawStatus as FilterKey) : "todos";
  const initialCreateOpen = first(params.novo) === "1";

  const { data } = await ctx.supabase
    .from("posts")
    .select("id, title, slug, excerpt, content, cover_image_url, published_at, deleted_at, updated_at, created_at")
    .order("created_at", { ascending: false });

  const all = (data ?? []) as AdminPostRow[];
  const counts: Record<FilterKey, number> = {
    todos: all.length,
    publicado: all.filter((post) => !post.deleted_at && post.published_at).length,
    rascunho: all.filter((post) => !post.deleted_at && !post.published_at).length,
    excluidos: all.filter((post) => Boolean(post.deleted_at)).length,
  };
  const activeCount = all.filter((post) => !post.deleted_at).length;

  const posts = all.filter((post) => {
    if (filter === "publicado") return !post.deleted_at && Boolean(post.published_at);
    if (filter === "rascunho") return !post.deleted_at && !post.published_at;
    if (filter === "excluidos") return Boolean(post.deleted_at);
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Conteúdo"
        title="Posts"
        description="Publicações exibidas na home pública e na área logada. Limite de 50 posts ativos; exclusão é lógica (soft delete) e libera vaga no limite."
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar posts">
        {FILTERS.map((item) => (
          <AdminFilterLink
            key={item.key}
            href={withQuery("/admin/posts", { status: item.key === "todos" ? null : item.key })}
            active={filter === item.key}
          >
            {item.label} ({counts[item.key]})
          </AdminFilterLink>
        ))}
      </nav>

      <PostsManager
        posts={posts}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "posts", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "posts", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "posts", "delete")}
        initialCreateOpen={initialCreateOpen}
        filter={filter}
        activeCount={activeCount}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { ComplementaryManager, type AdminComplementaryRow } from "@/components/admin/complementary-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";
import type { AccessType, ComplementaryCategory } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Cursos complementares — Admin Conexão TI" };

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "ativos", label: "Ativos" },
  { key: "inativos", label: "Inativos" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function AdminCursosComplementaresPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("complementary_courses", "/admin/cursos-complementares");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const rawStatus = first(params.status);
  const filter: FilterKey = FILTERS.some((item) => item.key === rawStatus) ? (rawStatus as FilterKey) : "todos";
  const initialCreateOpen = first(params.novo) === "1";

  const [{ data: courses }, { data: tags }] = await Promise.all([
    ctx.supabase
      .from("complementary_courses")
      .select("id, title, platform, category, description, level, duration_label, access_type, language, url, is_active")
      .order("title", { ascending: true }),
    ctx.supabase.from("complementary_course_tags").select("complementary_course_id, tag").order("tag", { ascending: true }),
  ]);

  const tagsByCourse = new Map<string, string[]>();
  for (const tag of tags ?? []) {
    const list = tagsByCourse.get(tag.complementary_course_id) ?? [];
    list.push(tag.tag);
    tagsByCourse.set(tag.complementary_course_id, list);
  }

  const all: AdminComplementaryRow[] = (courses ?? []).map((course) => ({
    ...course,
    category: course.category as ComplementaryCategory,
    access_type: course.access_type as AccessType,
    tags: tagsByCourse.get(course.id) ?? [],
  }));

  const counts: Record<FilterKey, number> = {
    todos: all.length,
    ativos: all.filter((item) => item.is_active).length,
    inativos: all.filter((item) => !item.is_active).length,
  };
  const filtered = all.filter((item) => {
    if (filter === "ativos") return item.is_active;
    if (filter === "inativos") return !item.is_active;
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Estudos"
        title="Cursos complementares"
        description="Curadoria de cursos livres e recursos. Cada link é único no banco; tags ficam em tabela filha (1FN)."
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar cursos complementares">
        {FILTERS.map((item) => (
          <AdminFilterLink
            key={item.key}
            href={withQuery("/admin/cursos-complementares", { status: item.key === "todos" ? null : item.key })}
            active={filter === item.key}
          >
            {item.label} ({counts[item.key]})
          </AdminFilterLink>
        ))}
      </nav>

      <ComplementaryManager
        courses={filtered}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "complementary_courses", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "complementary_courses", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "complementary_courses", "delete")}
        initialCreateOpen={initialCreateOpen}
        filter={filter}
      />
    </div>
  );
}

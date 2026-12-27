import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { CoursesManager, type AdminCourseRow } from "@/components/admin/courses-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import type { CourseArea, DegreeType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Cursos — Admin Conexão TI" };

export default async function AdminCursosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("courses", "/admin/cursos");
  const params = await searchParams;
  const novo = Array.isArray(params.novo) ? params.novo[0] : params.novo;

  const [{ data: courses }, { data: items }] = await Promise.all([
    ctx.supabase
      .from("courses")
      .select("id, slug, name, degree_type, semesters, area, icon, summary, objective, example_project, work_areas, strengths, display_order")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
    ctx.supabase
      .from("course_curriculum_items")
      .select("course_id, position, name")
      .order("position", { ascending: true }),
  ]);

  const curriculumByCourse = new Map<string, string[]>();
  for (const item of items ?? []) {
    const list = curriculumByCourse.get(item.course_id) ?? [];
    list.push(item.name);
    curriculumByCourse.set(item.course_id, list);
  }

  const rows: AdminCourseRow[] = (courses ?? []).map((course) => ({
    ...course,
    degree_type: course.degree_type as DegreeType,
    area: course.area as CourseArea,
    curriculum: curriculumByCourse.get(course.id) ?? [],
  }));

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Estudos"
        title="Cursos"
        description="Guia de cursos de graduação em TI. A duração é derivada da quantidade de semestres e a grade curricular fica em tabela filha ordenada."
      />
      <CoursesManager
        courses={rows}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "courses", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "courses", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "courses", "delete")}
        initialCreateOpen={novo === "1"}
      />
    </div>
  );
}

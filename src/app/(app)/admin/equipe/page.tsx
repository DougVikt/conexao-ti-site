import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { TeamManager, type AdminTeamRow } from "@/components/admin/team-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Equipe — Admin Conexão TI" };

export default async function AdminEquipePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("team_members", "/admin/equipe");
  const params = await searchParams;
  const novo = Array.isArray(params.novo) ? params.novo[0] : params.novo;

  const [{ data: members }, { data: tags }] = await Promise.all([
    ctx.supabase
      .from("team_members")
      .select("id, name, role_title, bio, initials, photo_url, github_url, linkedin_url, instagram_url, display_order, is_active")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
    ctx.supabase.from("team_member_tags").select("team_member_id, tag").order("tag", { ascending: true }),
  ]);

  const tagsByMember = new Map<string, string[]>();
  for (const tag of tags ?? []) {
    const list = tagsByMember.get(tag.team_member_id) ?? [];
    list.push(tag.tag);
    tagsByMember.set(tag.team_member_id, list);
  }

  const rows: AdminTeamRow[] = (members ?? []).map((member) => ({
    ...member,
    tags: tagsByMember.get(member.id) ?? [],
  }));

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Conteúdo"
        title="Equipe / ADMs"
        description="Membros da equipe exibidos em /adms e /inicio/adms. Envie fotos reais (convertidas para WebP ≤ 150 KB) ou use as iniciais estilizadas."
      />
      <TeamManager
        members={rows}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "team_members", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "team_members", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "team_members", "delete")}
        initialCreateOpen={novo === "1"}
      />
    </div>
  );
}

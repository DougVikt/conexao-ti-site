import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { NoticesManager, type AdminNoticeRow } from "@/components/admin/notices-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { addMonths, toSaoPauloDateString, toSaoPauloDateTimeLocal } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Avisos — Admin Conexão TI" };

export default async function AdminAvisosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("notices", "/admin/avisos");
  const params = await searchParams;
  const novo = Array.isArray(params.novo) ? params.novo[0] : params.novo;

  const { data } = await ctx.supabase
    .from("notices")
    .select("id, title, content, expires_at, created_at, updated_at")
    .order("created_at", { ascending: false });

  const notices: AdminNoticeRow[] = (data ?? []) as AdminNoticeRow[];
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade"
        title="Avisos"
        description="Comunicados com expiração obrigatória (TTL). O aviso ativo mais recente aparece no topo da home logada e todos ficam na central /inicio/avisos."
      />
      <NoticesManager
        notices={notices}
        todayIso={toSaoPauloDateString(now)}
        defaultExpiresAt={toSaoPauloDateTimeLocal(addMonths(now, 1))}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "notices", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "notices", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "notices", "delete")}
        initialCreateOpen={novo === "1"}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ChannelsManager, type AdminChannelRow } from "@/components/admin/channels-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Canais — Admin Conexão TI" };

export default async function AdminCanaisPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("channels", "/admin/canais");
  const params = await searchParams;
  const initialCreateOpen = (Array.isArray(params.novo) ? params.novo[0] : params.novo) === "1";

  const { data } = await ctx.supabase
    .from("social_channels")
    .select("id, name, handle, url, icon, badge, description, cta, display_order, is_active")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  const channels: AdminChannelRow[] = (data ?? []) as AdminChannelRow[];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Conteúdo"
        title="Canais"
        description="Canais oficiais exibidos na home e na navbar pública (os 3 primeiros ativos aparecem como ícones no topo)."
      />
      <ChannelsManager
        channels={channels}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "channels", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "channels", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "channels", "delete")}
        initialCreateOpen={initialCreateOpen}
      />
    </div>
  );
}

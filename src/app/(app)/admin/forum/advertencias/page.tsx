import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ForumWarningsManager } from "@/components/admin/forum-warnings-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { getForumWarnableMembers, getForumWarnings } from "@/lib/data/forum";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Advertências do fórum — Admin Conexão TI" };

export default async function AdminForumWarningsPage() {
  const ctx = await requireAdminModule("forum", "/admin/forum/advertencias");
  const canUpdate = canPerform(ctx.profile.profileType, ctx.permissions, "forum", "update");

  const [warnings, members] = await Promise.all([
    getForumWarnings(),
    canUpdate
      ? getForumWarnableMembers({ id: ctx.profile.id, profileType: ctx.profile.profileType })
      : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade · Fórum"
        title="Advertências"
        description="Registre advertências para membros por descumprimento das regras do fórum. A advertência não suspende a conta; para suspender ou inativar um usuário, use a página Usuários. Todas as advertências geram registro de auditoria."
        actions={
          <>
            <a href="/admin/forum" className="btn-ghost btn-sm">
              <i className="bi bi-arrow-left" aria-hidden="true" /> Visão geral
            </a>
            <a href="/admin/usuarios" className="btn-cta-secondary btn-sm">
              <i className="bi bi-people" aria-hidden="true" /> Gerenciar usuários
            </a>
          </>
        }
      />

      <ForumWarningsManager
        members={members.map((member) => ({
          id: member.id,
          fullName: member.fullName,
          profileType: member.profileType,
        }))}
        warnings={warnings}
        canUpdate={canUpdate}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ForumCategoriesManager } from "@/components/admin/forum-categories-manager";
import { requireSuperAdminPage } from "@/lib/auth/permissions-server";
import { getForumCategories } from "@/lib/data/forum";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Categorias do fórum — Admin Conexão TI" };

export default async function AdminForumCategoriesPage() {
  await requireSuperAdminPage("/admin/forum/categorias");
  const categories = await getForumCategories();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade · Fórum"
        title="Categorias e subfóruns"
        description="Estrutura do fórum em dois níveis: áreas principais e subfóruns. Exclusivo do Super Admin. Subfóruns podem ser ocultos (visíveis só para a equipe do fórum), arquivados (somente leitura) ou “só equipe abre tópicos” (exige a ação create do módulo Fórum). Categorias só podem ser excluídas se não tiverem subfóruns nem tópicos."
        actions={
          <>
            <a href="/admin/forum" className="btn-ghost btn-sm">
              <i className="bi bi-arrow-left" aria-hidden="true" /> Visão geral
            </a>
            <a href="/inicio/forum" className="btn-ghost btn-sm">
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Abrir fórum
            </a>
          </>
        }
      />

      <div className="ct-alert ct-alert-warn flex items-start gap-2" role="note">
        <i className="bi bi-shield-lock mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Alterações de estrutura são exclusivas do Super Admin e ficam registradas na auditoria. Os admins com o
          módulo <strong>Fórum</strong> continuam podendo moderar tópicos e mensagens, mas não criam nem editam
          categorias. A ordem das áreas e subfóruns é definida pelo campo <strong>Posição</strong>.
        </span>
      </div>

      <ForumCategoriesManager categories={categories} />
    </div>
  );
}

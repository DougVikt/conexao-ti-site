import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { ForumReportsManager } from "@/components/admin/forum-reports-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { getForumReports } from "@/lib/data/forum";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Denúncias do fórum — Admin Conexão TI" };

const FILTERS = [
  { key: "todas", label: "Todas" },
  { key: "aberta", label: "Abertas" },
  { key: "resolvida", label: "Resolvidas" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function AdminForumReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("forum", "/admin/forum/denuncias");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const rawFiltro = first(params.filtro).toLowerCase();
  const filter: FilterKey = FILTERS.some((item) => item.key === rawFiltro) ? (rawFiltro as FilterKey) : "aberta";

  const allReports = await getForumReports();
  const counts: Record<FilterKey, number> = {
    todas: allReports.length,
    aberta: allReports.filter((report) => report.status === "aberta").length,
    resolvida: allReports.filter((report) => report.status === "resolvida").length,
  };
  const filtered = allReports.filter((report) => (filter === "todas" ? true : report.status === filter));
  const canUpdate = canPerform(ctx.profile.profileType, ctx.permissions, "forum", "update");

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade · Fórum"
        title="Denúncias"
        description="Denúncias de mensagens feitas pelos membros. Resolver uma denúncia registra a auditoria, mas não oculta nem exclui a mensagem automaticamente — use o link para abrir o tópico e aplicar a moderação adequada (ocultar, excluir ou advertir)."
        actions={
          <a href="/admin/forum" className="btn-ghost btn-sm">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Visão geral
          </a>
        }
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar denúncias">
        {FILTERS.map((item) => (
          <AdminFilterLink
            key={item.key}
            href={withQuery("/admin/forum/denuncias", { filtro: item.key === "aberta" ? null : item.key })}
            active={filter === item.key}
          >
            {item.label} ({counts[item.key]})
          </AdminFilterLink>
        ))}
      </nav>

      <ForumReportsManager reports={filtered} canUpdate={canUpdate} filter={filter} />
    </div>
  );
}

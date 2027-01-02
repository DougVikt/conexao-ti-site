import type { Metadata } from "next";
import Link from "next/link";
import { AdminEmptyState, AdminPageHeader } from "@/components/admin/admin-ui";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { getForumHistory } from "@/lib/data/forum";
import { FORUM_BASE } from "@/lib/forum";
import { formatDateTimeBR } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Histórico do fórum — Admin Conexão TI" };

const ENTITY_LABELS: Record<string, string> = {
  forum_topics: "Tópico",
  forum_posts: "Mensagem",
  forum_categories: "Categoria",
  forum_reports: "Denúncia",
  forum_warnings: "Advertência",
};

function entityHref(entity: string, entityId: string | null): string | null {
  if (!entityId) return null;
  if (entity === "forum_topics") return `${FORUM_BASE}/topico/${entityId}`;
  if (entity === "forum_categories") return "/admin/forum/categorias";
  if (entity === "forum_reports") return "/admin/forum/denuncias";
  if (entity === "forum_warnings") return "/admin/forum/advertencias";
  return null;
}

export default async function AdminForumHistoryPage() {
  await requireAdminModule("forum", "/admin/forum/historico");
  const history = await getForumHistory();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade · Fórum"
        title="Histórico de moderação"
        description="Ações de moderação do fórum registradas na auditoria: publicações criadas, edições e exclusões feitas pela equipe, moderação de tópicos e mensagens, advertências, denúncias e alterações de categorias. Visível apenas para quem tem acesso ao módulo Fórum."
        actions={
          <a href="/admin/forum" className="btn-ghost btn-sm">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Visão geral
          </a>
        }
      />

      {history.length === 0 ? (
        <AdminEmptyState
          icon="bi-clock-history"
          title="Nenhum registro de moderação ainda"
          description="As ações da equipe do fórum aparecerão aqui em ordem cronológica, com autor, ação, alvo e alterações."
        />
      ) : (
        <>
          <p className="text-sm text-[var(--text-muted)]">
            {history.length === 1 ? "1 registro" : `${history.length} registros`} mais recentes (limite de 200)
          </p>
          <div className="forum-table-wrap ct-card">
            <table className="forum-table">
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem</th>
                  <th scope="col">Ação</th>
                  <th scope="col">Alvo</th>
                  <th scope="col">Alterações</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry) => {
                  const href = entityHref(entry.entity, entry.entityId);
                  const entityLabel = ENTITY_LABELS[entry.entity] ?? entry.entity;
                  return (
                    <tr key={entry.id}>
                      <td data-label="Quando" className="whitespace-nowrap font-code text-[0.76rem]">
                        {formatDateTimeBR(entry.createdAt)}
                      </td>
                      <td data-label="Quem">{entry.actorName}</td>
                      <td data-label="Ação">
                        <span className="forum-badge forum-badge--muted">{entry.actionLabel}</span>
                        <div className="forum-table__muted mt-0.5 font-code text-[0.68rem]">{entry.action}</div>
                      </td>
                      <td data-label="Alvo">
                        {href ? (
                          <Link href={href} className="text-[var(--brand-primary)] hover:underline">
                            {entityLabel}
                          </Link>
                        ) : (
                          entityLabel
                        )}
                        {entry.entityId ? (
                          <div className="forum-table__muted font-code text-[0.68rem]">
                            {entry.entityId.slice(0, 8)}…
                          </div>
                        ) : null}
                      </td>
                      <td data-label="Alterações" className="text-[0.8rem] text-[var(--text-muted)]">
                        {entry.changes.length === 0 ? (
                          "—"
                        ) : (
                          <ul className="flex flex-col gap-0.5">
                            {entry.changes.map((change, index) => (
                              <li key={`${entry.id}-${change.field}-${index}`}>
                                <span className="font-code text-[0.72rem] text-[var(--text-subtle)]">
                                  {change.field}
                                </span>
                                :{" "}
                                {change.oldValue !== null && change.oldValue !== ""
                                  ? `${change.oldValue} → `
                                  : ""}
                                {change.newValue !== null && change.newValue !== "" ? change.newValue : "—"}
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

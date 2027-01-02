import type { Metadata } from "next";
import Link from "next/link";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import {
  getForumCategories,
  getForumGlobalStats,
  getForumHistory,
  getForumReports,
  getForumStorageStatus,
  getForumWarnings,
  sortForumCategories,
} from "@/lib/data/forum";
import {
  FORUM_BASE,
  FORUM_STORAGE_LIMIT_BYTES,
  FORUM_STORAGE_WARNING_PERCENT,
} from "@/lib/forum";
import { formatBytes, formatDateTimeBR } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Fórum — Admin Conexão TI" };

const ENTITY_LABELS: Record<string, string> = {
  forum_topics: "Tópico",
  forum_posts: "Mensagem",
  forum_categories: "Categoria",
  forum_reports: "Denúncia",
  forum_warnings: "Advertência",
};

export default async function AdminForumOverviewPage() {
  const ctx = await requireAdminModule("forum", "/admin/forum");

  const [globalStats, storage, reports, warnings, history, categories] = await Promise.all([
    getForumGlobalStats(),
    getForumStorageStatus(),
    getForumReports(),
    getForumWarnings(),
    getForumHistory(),
    getForumCategories(),
  ]);

  const { areas } = sortForumCategories(categories);
  const subforumCount = categories.filter((category) => category.parent_id !== null).length;
  const openReports = reports.filter((report) => report.status === "aberta").length;
  const resolvedReports = reports.length - openReports;
  const recentHistory = history.slice(0, 8);
  const canUpdate = canPerform(ctx.profile.profileType, ctx.permissions, "forum", "update");

  const usedBytes = storage?.used_bytes ?? 0;
  const limitBytes = storage?.limit_bytes || FORUM_STORAGE_LIMIT_BYTES;
  const percent = Math.max(0, Math.min(100, storage?.percent ?? 0));
  const meterClass =
    percent >= 100
      ? "forum-meter__fill forum-meter__fill--danger"
      : percent >= FORUM_STORAGE_WARNING_PERCENT
        ? "forum-meter__fill forum-meter__fill--warn"
        : "forum-meter__fill";

  const storageBadge = storage?.is_blocked ? (
    <span className="forum-badge forum-badge--hidden">
      <i className="bi bi-x-octagon-fill" aria-hidden="true" /> Publicações bloqueadas (100%)
    </span>
  ) : percent >= FORUM_STORAGE_WARNING_PERCENT ? (
    <span className="forum-badge forum-badge--locked">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" /> Aviso (≥ {FORUM_STORAGE_WARNING_PERCENT}%)
    </span>
  ) : (
    <span className="forum-badge forum-badge--solved">
      <i className="bi bi-check-circle-fill" aria-hidden="true" /> Publicações liberadas
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade"
        title="Fórum"
        description="Visão geral da moderação do fórum: denúncias, advertências, histórico de ações e uso de armazenamento do banco de dados (limite de 400 MB)."
        actions={
          <>
            <Link href={FORUM_BASE} className="btn-ghost btn-sm">
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Abrir fórum
            </Link>
            {ctx.isSuperAdmin ? (
              <Link href="/admin/forum/categorias" className="btn-cta-secondary btn-sm">
                <i className="bi bi-diagram-3" aria-hidden="true" /> Categorias
              </Link>
            ) : null}
          </>
        }
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Seções da moderação do fórum">
        <AdminFilterLink href="/admin/forum" active>
          Visão geral
        </AdminFilterLink>
        <AdminFilterLink href="/admin/forum/denuncias" active={false}>
          Denúncias{openReports > 0 ? ` (${openReports})` : ""}
        </AdminFilterLink>
        <AdminFilterLink href="/admin/forum/advertencias" active={false}>
          Advertências
        </AdminFilterLink>
        <AdminFilterLink href="/admin/forum/historico" active={false}>
          Histórico
        </AdminFilterLink>
        {ctx.isSuperAdmin ? (
          <AdminFilterLink href="/admin/forum/categorias" active={false}>
            Categorias
          </AdminFilterLink>
        ) : null}
      </nav>

      <div className="forum-stats-grid">
        <div className="forum-stat">
          <p className="forum-stat__value">{globalStats.topics}</p>
          <p className="forum-stat__label">Tópicos</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{globalStats.posts}</p>
          <p className="forum-stat__label">Mensagens</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{globalStats.members}</p>
          <p className="forum-stat__label">Membros ativos</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{areas.length}</p>
          <p className="forum-stat__label">Áreas</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{subforumCount}</p>
          <p className="forum-stat__label">Subfóruns</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{openReports}</p>
          <p className="forum-stat__label">Denúncias abertas</p>
        </div>
        <div className="forum-stat">
          <p className="forum-stat__value">{warnings.length}</p>
          <p className="forum-stat__label">Advertências</p>
        </div>
      </div>

      <section className="ct-card ct-card-pad" aria-labelledby="forum-storage-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="forum-storage-title" className="font-title text-lg font-bold text-white">
              Armazenamento do banco de dados
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-[var(--text-muted)]">
              O fórum usa o mesmo banco do site (plano do Supabase). A partir de{" "}
              {FORUM_STORAGE_WARNING_PERCENT}% do limite de 400 MB a equipe recebe aviso; ao atingir 100%, novas
              publicações e respostas são bloqueadas automaticamente até liberar espaço. Nada é apagado
              automaticamente. Excluir tópicos/mensagens pela moderação (ação <strong>delete</strong>) libera espaço.
            </p>
          </div>
          {storageBadge}
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-white">
              <strong>{formatBytes(usedBytes)}</strong>
              <span className="text-[var(--text-muted)]"> de {formatBytes(limitBytes)}</span>
            </span>
            <span className="font-code text-[0.78rem] text-[var(--text-muted)]">{percent.toFixed(1)}%</span>
          </div>
          <div
            className="forum-meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
            aria-label="Uso do banco de dados em relação ao limite do fórum"
          >
            <div className={meterClass} style={{ width: `${percent}%` }} />
          </div>
          <p className="ct-help">
            Limite de referência do fórum: 400 MB. Aviso: 80% (320 MB). Bloqueio: 100%. O cálculo considera o tamanho
            total do banco do projeto Supabase, não apenas as tabelas do fórum.
          </p>
        </div>
      </section>

      {!canUpdate ? (
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="status">
          <i className="bi bi-info-circle mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Você tem acesso de leitura ao módulo Fórum (ação <strong>create</strong> liberada para abrir tópicos em
            fóruns “só equipe”). Para moderar tópicos, resolver denúncias e advertir membros é necessária a ação{" "}
            <strong>update</strong>; para excluir definitivamente, a ação <strong>delete</strong>.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="ct-card ct-card-pad flex flex-col gap-2" aria-labelledby="forum-reports-card-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="forum-reports-card-title" className="font-title text-base font-bold text-white">
              Denúncias
            </h2>
            <i className="bi bi-flag text-[var(--brand-primary)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            {openReports === 0
              ? "Nenhuma denúncia aguardando análise."
              : openReports === 1
                ? "1 denúncia aberta aguardando análise."
                : `${openReports} denúncias abertas aguardando análise.`}
          </p>
          <p className="forum-table__muted">
            {resolvedReports} {resolvedReports === 1 ? "resolvida" : "resolvidas"} · {reports.length}{" "}
            {reports.length === 1 ? "registrada" : "registradas"}
          </p>
          <Link href="/admin/forum/denuncias" className="forum-tool mt-auto self-start">
            <i className="bi bi-flag" aria-hidden="true" /> Ver denúncias
          </Link>
        </section>

        <section className="ct-card ct-card-pad flex flex-col gap-2" aria-labelledby="forum-warnings-card-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="forum-warnings-card-title" className="font-title text-base font-bold text-white">
              Advertências
            </h2>
            <i className="bi bi-exclamation-triangle text-[var(--brand-primary)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            {warnings.length === 0
              ? "Nenhuma advertência registrada."
              : warnings.length === 1
                ? "1 advertência registrada."
                : `${warnings.length} advertências registradas.`}
          </p>
          <p className="forum-table__muted">Sem suspensão automática de conta.</p>
          <Link href="/admin/forum/advertencias" className="forum-tool mt-auto self-start">
            <i className="bi bi-exclamation-triangle" aria-hidden="true" /> Ver advertências
          </Link>
        </section>

        <section className="ct-card ct-card-pad flex flex-col gap-2" aria-labelledby="forum-structure-card-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="forum-structure-card-title" className="font-title text-base font-bold text-white">
              Estrutura do fórum
            </h2>
            <i className="bi bi-diagram-3 text-[var(--brand-primary)]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            {areas.length} {areas.length === 1 ? "área principal" : "áreas principais"} e {subforumCount}{" "}
            {subforumCount === 1 ? "subfórum" : "subfóruns"}.
          </p>
          <p className="forum-table__muted">
            {categories.filter((category) => category.is_hidden).length} ocultas ·{" "}
            {categories.filter((category) => category.is_archived).length} arquivadas ·{" "}
            {categories.filter((category) => category.staff_only).length} só equipe
          </p>
          {ctx.isSuperAdmin ? (
            <Link href="/admin/forum/categorias" className="forum-tool mt-auto self-start">
              <i className="bi bi-diagram-3" aria-hidden="true" /> Gerenciar categorias
            </Link>
          ) : (
            <span className="forum-table__muted mt-auto text-[0.78rem]">
              Categorias e estrutura são exclusivas do Super Admin.
            </span>
          )}
        </section>
      </div>

      <section className="ct-card ct-card-pad" aria-labelledby="forum-recent-history-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="forum-recent-history-title" className="font-title text-lg font-bold text-white">
            Histórico recente de moderação
          </h2>
          <Link href="/admin/forum/historico" className="forum-tool">
            <i className="bi bi-clock-history" aria-hidden="true" /> Ver histórico completo
          </Link>
        </div>
        {recentHistory.length === 0 ? (
          <p className="forum-table__empty !px-0">
            Nenhuma ação de moderação registrada ainda. Fixar, fechar, mover, ocultar, resolver, advertir, editar e
            excluir geram registros de auditoria.
          </p>
        ) : (
          <div className="forum-table-wrap mt-3">
            <table className="forum-table">
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem</th>
                  <th scope="col">Ação</th>
                  <th scope="col">Alvo</th>
                  <th scope="col">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td data-label="Quando" className="whitespace-nowrap font-code text-[0.76rem]">
                      {formatDateTimeBR(entry.createdAt)}
                    </td>
                    <td data-label="Quem">{entry.actorName}</td>
                    <td data-label="Ação">
                      <span className="forum-badge forum-badge--muted">{entry.actionLabel}</span>
                    </td>
                    <td data-label="Alvo">{ENTITY_LABELS[entry.entity] ?? entry.entity}</td>
                    <td data-label="Detalhes" className="text-[0.8rem] text-[var(--text-muted)]">
                      {entry.changes.length === 0
                        ? "—"
                        : entry.changes
                            .slice(0, 3)
                            .map((change) =>
                              change.oldValue !== null && change.newValue !== null
                                ? `${change.field}: ${change.oldValue} → ${change.newValue}`
                                : `${change.field}: ${change.newValue ?? change.oldValue ?? "—"}`,
                            )
                            .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="ct-card ct-card-pad" aria-labelledby="forum-permissions-help-title">
        <h2 id="forum-permissions-help-title" className="font-title text-lg font-bold text-white">
          O que cada ação do módulo Fórum permite
        </h2>
        <ul className="mt-2 grid gap-2 text-sm text-[var(--text-muted)] md:grid-cols-3">
          <li>
            <strong className="text-white">Qualquer ação (create, update ou delete):</strong> acessar o painel do
            fórum, ver denúncias, advertências e histórico.
          </li>
          <li>
            <strong className="text-white">create:</strong> abrir tópicos e anúncios em fóruns “só equipe” e mover
            tópicos para eles.
          </li>
          <li>
            <strong className="text-white">update:</strong> fixar, fechar, mover, ocultar/reexibir, editar, editar
            títulos, marcar como resolvido, advertir membros e resolver/reabrir denúncias.
          </li>
          <li>
            <strong className="text-white">delete:</strong> excluir definitivamente tópicos e mensagens (a primeira
            mensagem de um tópico só sai excluindo o tópico).
          </li>
          <li>
            <strong className="text-white">Super Admin:</strong> possui todas as ações e é o único que gerencia
            categorias e estrutura do fórum; papéis e suspensão de contas ficam em{" "}
            <Link href="/admin/usuarios" className="text-[var(--brand-primary)] hover:underline">
              Usuários
            </Link>
            .
          </li>
          <li>
            <strong className="text-white">Sem suspensão pelo fórum:</strong> advertências não bloqueiam a conta;
            qualquer suspensão é feita manualmente em Usuários e registrada na auditoria.
          </li>
        </ul>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ForumAvatar, ForumBreadcrumbs, ForumPager, ForumPanel, ForumRoleMark } from "@/components/forum/forum-ui";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getForumMembers } from "@/lib/data/forum";
import { FORUM_BASE, FORUM_MEMBERS_PER_PAGE, forumMemberHref } from "@/lib/forum";
import { formatDateBR } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Membros do fórum — Conexão TI",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ForumMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/membros`);

  const q = first(query.q).trim().slice(0, 80);
  const parsedPage = Number.parseInt(first(query.p), 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const result = await getForumMembers(q || null, page);
  const basePath = `${FORUM_BASE}/membros`;

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={[{ label: "Membros" }]} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <h1 className="page-title mt-2">Membros</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            Conheça quem participa do fórum. O nome, o avatar e o papel vêm da conta da Conexão TI; biografia e
            assinatura podem ser editadas em “Perfil do fórum”.
          </p>
        </header>
        <div className="forum-hero__actions">
          <Link href={`${FORUM_BASE}/perfil`} className="forum-btn">
            <i className="bi bi-person-gear" aria-hidden="true" /> Perfil do fórum
          </Link>
          <Link href={FORUM_BASE} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Índice do fórum
          </Link>
        </div>
      </div>

      <form method="get" action={basePath} className="ct-card ct-card-pad forum-filters" aria-label="Buscar membros">
        <div className="forum-filters__field forum-filters__grow">
          <label htmlFor="forum-members-q">Buscar membro</label>
          <input
            id="forum-members-q"
            name="q"
            type="search"
            defaultValue={q}
            className="ct-input"
            placeholder="Nome do membro…"
            maxLength={80}
          />
        </div>
        <button type="submit" className="forum-btn">
          <i className="bi bi-search" aria-hidden="true" /> Buscar
        </button>
        {q ? (
          <Link href={basePath} className="forum-btn forum-btn--ghost">
            <i className="bi bi-x-circle" aria-hidden="true" /> Limpar
          </Link>
        ) : null}
      </form>

      <ForumPanel
        title={q ? `Resultados para “${q}”` : "Membros ativos"}
        aside={
          result.total > 0
            ? `${result.total} ${result.total === 1 ? "membro" : "membros"} · Página ${result.page} de ${result.pages}`
            : "Nenhum membro"
        }
      >
        {result.items.length === 0 ? (
          <p className="forum-table__empty">
            {q
              ? `Nenhum membro encontrado para “${q}”.`
              : "Nenhum membro ativo disponível ainda."}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {result.items.map((member) => (
              <li
                key={member.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <ForumAvatar author={member} size="sm" />
                  <div className="min-w-0">
                    <p className="forum-author__name">
                      <Link href={forumMemberHref(member.id)}>{member.full_name}</Link>
                      <ForumRoleMark profileType={member.profile_type} />
                    </p>
                    <p className="forum-table__muted mt-0.5">
                      Membro desde {formatDateBR(member.joined_at)}
                    </p>
                    {member.bio ? (
                      <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-[var(--text-muted)]">{member.bio}</p>
                    ) : null}
                  </div>
                </div>
                <Link
                  href={forumMemberHref(member.id)}
                  className="forum-tool shrink-0 self-start"
                  aria-label={`Ver perfil de ${member.full_name}`}
                >
                  <i className="bi bi-person" aria-hidden="true" /> Ver perfil
                </Link>
              </li>
            ))}
          </ul>
        )}
      </ForumPanel>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ForumPager
          page={result.page}
          pages={result.pages}
          basePath={basePath}
          query={{ q: q || null }}
          pageParam="p"
          drop={[]}
        />
        {result.total > 0 ? (
          <span className="forum-table__muted">
            Exibindo {result.items.length} de {result.total} · {FORUM_MEMBERS_PER_PAGE} por página
          </span>
        ) : null}
      </div>

      {profile.profileType !== "user" ? (
        <p className="forum-note">
          <i className="bi bi-shield-lock" aria-hidden="true" /> A moderação do fórum fica em{" "}
          <Link href="/admin/forum" className="text-[var(--brand-primary)] hover:underline">
            Admin → Fórum
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}

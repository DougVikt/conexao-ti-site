import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForumAvatar, ForumBreadcrumbs, ForumPanel, ForumRoleMark } from "@/components/forum/forum-ui";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getForumMemberProfile, isUuid } from "@/lib/data/forum";
import { FORUM_BASE, FORUM_ROLE_LABELS, forumCategoryHref, forumMemberHref, forumTopicHref } from "@/lib/forum";
import { ForumBbcode, FORUM_SIGNATURE_TAGS } from "@/lib/forum-bbcode";
import { formatDateBR, formatDateLongBR, formatDateTimeBR } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Perfil do membro — Fórum — Conexão TI",
};

export default async function ForumMemberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/membros/${id}`);

  if (!isUuid(id)) notFound();

  const { profile: member, recent } = await getForumMemberProfile(id);
  if (!member) notFound();

  const isOwn = member.id === profile.id;
  const roleLabel = FORUM_ROLE_LABELS[member.profile_type] ?? "Membro";

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={[{ label: "Membros", href: `${FORUM_BASE}/membros` }, { label: member.full_name }]} />
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <ForumAvatar author={member} />
          <div className="min-w-0">
            <p className="section-eyebrow">
              <span className="section-eyebrow__num">{"//"}</span> Perfil do fórum
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <h1 className="page-title">{member.full_name}</h1>
              <ForumRoleMark profileType={member.profile_type} />
              <span className="pill pill-info">{roleLabel}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Membro desde {formatDateLongBR(member.joined_at)}
            </p>
          </div>
        </header>
        <div className="forum-hero__actions">
          {isOwn ? (
            <Link href={`${FORUM_BASE}/perfil`} className="forum-btn">
              <i className="bi bi-person-gear" aria-hidden="true" /> Editar perfil do fórum
            </Link>
          ) : null}
          <Link
            href={withQuery(`${FORUM_BASE}/pesquisa`, { autor: member.full_name })}
            className="forum-btn forum-btn--ghost"
          >
            <i className="bi bi-search" aria-hidden="true" /> Tópicos deste membro
          </Link>
          <Link href={`${FORUM_BASE}/membros`} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Todos os membros
          </Link>
        </div>
      </div>

      <ForumPanel title="Sobre o membro">
        {member.bio.trim() ? (
          <div className="px-4 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
            <p className="whitespace-pre-line">{member.bio}</p>
          </div>
        ) : (
          <p className="forum-table__empty">
            {isOwn ? "Você ainda não escreveu uma biografia. Edite o seu perfil do fórum." : "Sem biografia."}
          </p>
        )}
        {member.signature.trim() ? (
          <div className="border-t border-[var(--border-subtle)] px-4 py-3">
            <p className="forum-table__muted mb-1.5 text-[0.72rem] uppercase tracking-wide">Assinatura</p>
            <div className="forum-signature !mt-0 !border-0 !pt-0">
              <ForumBbcode source={member.signature} allowed={FORUM_SIGNATURE_TAGS} />
            </div>
          </div>
        ) : null}
      </ForumPanel>

      <ForumPanel
        title="Mensagens recentes"
        aside={
          <Link href={`${FORUM_BASE}/membros`} className="text-[var(--brand-primary)] hover:underline">
            Membros
          </Link>
        }
      >
        {recent.length === 0 ? (
          <p className="forum-table__empty">Nenhuma mensagem pública recente.</p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {recent.map((item) => (
              <li key={item.post_id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link
                    href={`${forumTopicHref(item.topic_id, item.post_id)}#post-${item.post_id}`}
                    className="font-title text-[0.95rem] font-bold text-white hover:text-[var(--brand-primary)]"
                  >
                    {item.topic_title}
                  </Link>
                  <p className="forum-table__muted mt-0.5">
                    em{" "}
                    <Link
                      href={forumCategoryHref(item.category_slug)}
                      className="text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
                    >
                      {item.category_name}
                    </Link>
                  </p>
                </div>
                <span className="forum-table__muted shrink-0 font-code">{formatDateTimeBR(item.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </ForumPanel>

      <p className="forum-note">
        <i className="bi bi-info-circle" aria-hidden="true" /> Avatar, nome e papel são definidos na sua conta. Este
        perfil do fórum mostra apenas o que você optou por compartilhar publicamente — veja a{" "}
        <Link href="/privacidade" className="text-[var(--brand-primary)] hover:underline">
          Política de Privacidade
        </Link>
        .
      </p>

      {isOwn ? (
        <p className="forum-table__muted">Conta criada em {formatDateBR(profile.createdAt)}.</p>
      ) : (
        <p className="forum-table__muted">
          Perfil público do fórum ·{" "}
          <Link href={forumMemberHref(member.id)} className="hover:text-[var(--brand-primary)]">
            link direto
          </Link>
        </p>
      )}
    </div>
  );
}

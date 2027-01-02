import type { Metadata } from "next";
import Link from "next/link";
import { ForumAvatar, ForumBreadcrumbs, ForumPanel, ForumRoleMark } from "@/components/forum/forum-ui";
import { ForumProfileForm } from "@/components/forum/forum-profile-form";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getOwnForumProfile } from "@/lib/data/forum";
import { FORUM_BASE, FORUM_ROLE_LABELS, forumMemberHref } from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";
import type { ForumAuthorRow } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Perfil do fórum — Conexão TI",
};

export default async function ForumProfilePage() {
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/perfil`);
  const forumProfile = await getOwnForumProfile(profile.id);

  const author: ForumAuthorRow = {
    id: profile.id,
    full_name: profile.fullName,
    avatar_url: profile.avatarUrl,
    profile_type: profile.profileType,
    bio: forumProfile.bio,
    signature: forumProfile.signature,
    joined_at: profile.createdAt,
  };

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={[{ label: "Perfil do fórum" }]} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <h1 className="page-title mt-2">Perfil do fórum</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            A identidade no fórum é a mesma da sua conta na Conexão TI: avatar, nome e papel são exibidos
            automaticamente. Aqui você edita apenas a biografia e a assinatura.
          </p>
        </header>
        <div className="forum-hero__actions">
          <Link href={forumMemberHref(profile.id)} className="forum-btn">
            <i className="bi bi-person" aria-hidden="true" /> Ver meu perfil público
          </Link>
          <Link href={FORUM_BASE} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Voltar ao fórum
          </Link>
        </div>
      </div>

      <ForumPanel title="Identidade na Conexão TI">
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
          <ForumAvatar author={author} />
          <div className="min-w-0">
            <div className="forum-author__name">
              <span>{profile.fullName}</span>
              <ForumRoleMark profileType={profile.profileType} />
            </div>
            <p className="forum-table__muted mt-0.5">{FORUM_ROLE_LABELS[profile.profileType]}</p>
            <p className="forum-table__muted mt-1 text-[0.8rem]">
              Para alterar nome, avatar, e-mail ou senha, use as{" "}
              <Link href="/inicio/configuracoes" className="text-[var(--brand-primary)] hover:underline">
                configurações da sua conta
              </Link>
              . A moderação não altera esses dados pelo fórum.
            </p>
          </div>
        </div>
      </ForumPanel>

      <ForumPanel title="Biografia e assinatura">
        <div className="p-4 sm:p-5">
          <ForumProfileForm bio={forumProfile.bio} signature={forumProfile.signature} />
        </div>
      </ForumPanel>

      <p className="forum-note">
        <i className="bi bi-shield-lock" aria-hidden="true" /> A biografia e a assinatura são visíveis para os demais
        membros ativos do fórum. Não inclua dados sensíveis. Ao solicitar a exclusão da conta, esses dados são apagados.
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ForumBreadcrumbs } from "@/components/forum/forum-ui";
import { ForumNotificationsList } from "@/components/forum/notifications-list";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getForumNotifications } from "@/lib/data/forum";
import { FORUM_BASE } from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Notificações do fórum — Conexão TI",
};

export default async function ForumNotificationsPage() {
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/notificacoes`);
  const notifications = await getForumNotifications(profile.id);

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={[{ label: "Notificações" }]} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <h1 className="page-title mt-2">Notificações</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            Avisos de novas respostas às suas mensagens e aos tópicos que você acompanha. As notificações lidas são
            removidas após 90 dias; as não lidas, após 180 dias.
          </p>
        </header>
        <div className="forum-hero__actions">
          <Link href={FORUM_BASE} className="forum-btn forum-btn--ghost">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Voltar ao fórum
          </Link>
        </div>
      </div>

      <ForumNotificationsList notifications={notifications} />
    </div>
  );
}

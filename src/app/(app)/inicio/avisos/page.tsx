import type { Metadata } from "next";
import { NoticesClient, type NoticeItem } from "@/components/member/notices-client";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getActiveNotices } from "@/lib/data/member";
import { formatDateTimeBR } from "@/lib/format";
import { sanitizeHtml } from "@/lib/sanitize";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Avisos — Conexão TI",
};

export default async function AvisosPage() {
  const profile = await requireActiveProfileOrRedirect("/inicio/avisos");
  const notices = await getActiveNotices(profile.id);

  const items: NoticeItem[] = notices.map((notice) => ({
    id: notice.id,
    title: notice.title,
    contentHtml: sanitizeHtml(notice.content),
    createdAt: formatDateTimeBR(notice.created_at),
    read: notice.read,
  }));

  return <NoticesClient notices={items} />;
}

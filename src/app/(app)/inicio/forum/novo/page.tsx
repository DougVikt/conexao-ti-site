import type { Metadata } from "next";
import Link from "next/link";
import { ForumBreadcrumbs, ForumPanel } from "@/components/forum/forum-ui";
import { TopicForm, type TopicFormAreaGroup } from "@/components/forum/topic-form";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  getForumCategories,
  getForumStorageStatus,
  getForumViewerPermissions,
  getPostableForumCategories,
} from "@/lib/data/forum";
import { FORUM_BASE, forumCategoryHref } from "@/lib/forum";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Novo tópico — Fórum — Conexão TI",
};

export default async function ForumNewTopicPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const profile = await requireActiveProfileOrRedirect(`${FORUM_BASE}/novo`);
  const rawCategoria = Array.isArray(query.categoria) ? query.categoria[0] : query.categoria;

  const [{ viewer }, categories, storage] = await Promise.all([
    getForumViewerPermissions(profile),
    getForumCategories(),
    getForumStorageStatus(),
  ]);

  const postable = getPostableForumCategories(categories, viewer);
  const groups: TopicFormAreaGroup[] = postable.map((group) => ({
    area: { id: group.area.id, name: group.area.name },
    forums: group.forums.map((forum) => ({
      id: forum.id,
      slug: forum.slug,
      name: forum.name,
      description: forum.description,
      rules: forum.rules,
    })),
  }));

  const initialForum = rawCategoria
    ? groups.flatMap((group) => group.forums).find((forum) => forum.id === rawCategoria) ?? null
    : null;

  const blocked = Boolean(storage?.is_blocked);
  const breadcrumbs: { label: string; href?: string }[] = [];
  if (initialForum) {
    breadcrumbs.push({ label: initialForum.name, href: forumCategoryHref(initialForum.slug) });
  }
  breadcrumbs.push({ label: "Novo tópico" });

  return (
    <div className="forum-shell">
      <div className="forum-hero">
        <ForumBreadcrumbs items={breadcrumbs} />
        <header>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Fórum
          </p>
          <h1 className="page-title mt-2">Novo tópico</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-muted)]">
            Escolha o subfórum adequado, escreva um título claro e detalhe sua mensagem. Você poderá editar o tópico
            nas próximas 24 horas.
          </p>
        </header>
      </div>

      <ForumPanel title="Dados do tópico">
        {groups.length === 0 ? (
          <div className="flex flex-col items-start gap-3 px-4 py-5">
            <p className="forum-table__empty !px-0 !py-0">
              {blocked
                ? "As publicações do fórum estão temporariamente pausadas porque o banco de dados atingiu o limite de armazenamento."
                : "Você não tem permissão para abrir tópicos em nenhum fórum disponível no momento."}
            </p>
            <Link href={FORUM_BASE} className="btn-ghost btn-sm">
              <i className="bi bi-arrow-left" aria-hidden="true" /> Voltar ao fórum
            </Link>
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            <TopicForm
              groups={groups}
              initialCategoryId={initialForum?.id ?? null}
              blocked={blocked}
              blockedReason="As publicações do fórum estão temporariamente pausadas porque o banco de dados atingiu o limite de armazenamento. A leitura continua disponível; nenhum conteúdo foi apagado."
            />
          </div>
        )}
      </ForumPanel>

      {!blocked ? (
        <p className="forum-note">
          <i className="bi bi-shield-check" aria-hidden="true" /> Ao publicar, você concorda com os{" "}
          <Link href="/termos" className="text-[var(--brand-primary)] hover:underline">
            Termos de uso
          </Link>{" "}
          e as regras do fórum. Não publique dados pessoais de terceiros nem conteúdo ofensivo.
        </p>
      ) : null}
    </div>
  );
}

import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { SupportManager, type AdminSupportMessageRow } from "@/components/admin/support-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import { withQuery } from "@/lib/url";
import type { SupportCategory, SupportStatus } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Suporte e feedback — Admin Conexão TI" };

const FILTERS = [
  { key: "todas", label: "Todas" },
  { key: "aguardando", label: "Aguardando" },
  { key: "respondidas", label: "Respondidas" },
  { key: "arquivadas", label: "Arquivadas" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

interface RawSupportRow {
  id: string;
  profile_id: string | null;
  category: SupportCategory;
  message: string;
  status: SupportStatus;
  reply: string | null;
  replied_by: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

function matchesFilter(status: SupportStatus, filter: FilterKey): boolean {
  if (filter === "aguardando") return status === "aberto" || status === "em_analise";
  if (filter === "respondidas") return status === "respondido";
  if (filter === "arquivadas") return status === "arquivado";
  return true;
}

export default async function AdminSuportePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("support", "/admin/suporte");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const rawFiltro = first(params.filtro).toLowerCase();
  const filter: FilterKey = FILTERS.some((item) => item.key === rawFiltro) ? (rawFiltro as FilterKey) : "todas";

  const { data: supportData, error: supportError } = await ctx.supabase
    .from("support_messages")
    .select(
      "id, profile_id, category, message, status, reply, replied_by, replied_at, created_at, updated_at",
    )
    .order("created_at", { ascending: false });
  if (supportError) {
    console.error("[admin/suporte] falha ao carregar mensagens", supportError.code ?? "unknown");
  }
  const rawMessages = (supportData ?? []) as RawSupportRow[];

  // Nomes de autores e respondedores via profiles (admins podem ler todos os perfis).
  const profileIds = Array.from(
    new Set(
      rawMessages
        .flatMap((row) => [row.profile_id, row.replied_by])
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const profileNames = new Map<string, string>();
  if (profileIds.length > 0) {
    try {
      const { data: profiles } = await ctx.supabase.from("profiles").select("id, full_name").in("id", profileIds);
      for (const profile of profiles ?? []) profileNames.set(profile.id, profile.full_name);
    } catch {
      // Sem nomes: mostra fallback.
    }
  }

  const allMessages: AdminSupportMessageRow[] = rawMessages.map((row) => ({
    id: row.id,
    profile_id: row.profile_id,
    author_name: row.profile_id ? profileNames.get(row.profile_id) ?? "Usuário" : "Conta removida",
    category: row.category,
    message: row.message,
    status: row.status,
    reply: row.reply,
    replied_by_name: row.replied_by ? profileNames.get(row.replied_by) ?? "Administração" : null,
    replied_at: row.replied_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  const counts: Record<FilterKey, number> = {
    todas: allMessages.length,
    aguardando: allMessages.filter((item) => matchesFilter(item.status, "aguardando")).length,
    respondidas: allMessages.filter((item) => matchesFilter(item.status, "respondidas")).length,
    arquivadas: allMessages.filter((item) => matchesFilter(item.status, "arquivadas")).length,
  };

  const filtered = allMessages
    .filter((item) => matchesFilter(item.status, filter))
    .sort((a, b) => {
      // Na fila de atendimento, as mais antigas primeiro.
      if (filter === "aguardando") return a.created_at.localeCompare(b.created_at);
      return b.created_at.localeCompare(a.created_at);
    });

  const canUpdate = canPerform(ctx.profile.profileType, ctx.permissions, "support", "update");
  const canDelete = canPerform(ctx.profile.profileType, ctx.permissions, "support", "delete");

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Comunidade"
        title="Suporte e feedback"
        description="Mensagens de suporte, feedback, sugestões e outros assuntos enviados por membros ativos na página /contato. Ao responder, o membro vê a resposta em “Suas solicitações” e recebe aviso por e-mail quando o envio está configurado."
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar mensagens de suporte">
        {FILTERS.map((item) => (
          <AdminFilterLink
            key={item.key}
            href={withQuery("/admin/suporte", { filtro: item.key === "todas" ? null : item.key })}
            active={filter === item.key}
          >
            {item.label} ({counts[item.key]})
          </AdminFilterLink>
        ))}
      </nav>

      <SupportManager
        messages={filtered}
        canUpdate={canUpdate}
        canDelete={canDelete}
        filter={filter}
      />
    </div>
  );
}

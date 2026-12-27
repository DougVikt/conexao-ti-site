import type { Metadata } from "next";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { GroupsManager, type AdminGroupRow } from "@/components/admin/groups-manager";
import {
  KeysManager,
  type AccessKeyStatus,
  type AdminAccessKeyRow,
  type KeyGroupOption,
  type KeyRedemptionRow,
} from "@/components/admin/keys-manager";
import { requireSuperAdminPage } from "@/lib/auth/permissions-server";
import { PRIVATE_METADATA } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { withQuery } from "@/lib/url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Chaves e grupos — Admin Conexão TI" };

const PAGE_SIZE = 25;

function currentTimeMs(): number {
  return Date.now();
}

type StatusFilter = "todas" | AccessKeyStatus;
type TypeFilter = "" | "grupo" | "admin";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "ativa", label: "Ativas" },
  { key: "expirada", label: "Expiradas" },
  { key: "esgotada", label: "Esgotadas" },
  { key: "revogada", label: "Revogadas" },
  { key: "todas", label: "Todas" },
];

interface RawRedemptionRow {
  access_key_id: string;
  profile_id: string;
  redeemed_at: string;
}

async function loadAuthEmails(): Promise<Map<string, string | null>> {
  const map = new Map<string, string | null>();
  try {
    const admin = createAdminClient();
    let page = 1;
    let lastPage = 1;
    do {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return map;
      for (const user of data.users) map.set(user.id, user.email ?? null);
      lastPage = data.lastPage ?? page;
      page += 1;
    } while (page <= lastPage && page <= 50);
  } catch {
    // Auth indisponível: e-mails aparecem como "—".
  }
  return map;
}

export default async function AdminChavesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireSuperAdminPage("/admin/chaves");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

  const aba = first(params.aba) === "grupos" ? "grupos" : "chaves";

  const rawStatus = first(params.status);
  const status: StatusFilter = STATUS_TABS.some((tab) => tab.key === rawStatus)
    ? (rawStatus as StatusFilter)
    : "ativa";
  const rawTipo = first(params.tipo);
  const tipo: TypeFilter = rawTipo === "grupo" || rawTipo === "admin" ? rawTipo : "";
  const parsedPage = Number.parseInt(first(params.pagina), 10);
  const pagina = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const [keysRes, groupsRes, profilesRes] = await Promise.all([
    ctx.supabase
      .from("access_keys")
      .select(
        "id, code_prefix, group_id, max_uses, expires_at, created_by, revoked_by, revoked_at, created_at, updated_at",
      )
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("groups")
      .select("id, name, slug, description, created_at, updated_at")
      .order("name", { ascending: true }),
    ctx.supabase.from("profiles").select("id, full_name, group_id").order("full_name", { ascending: true }),
  ]);

  const rawKeys = keysRes.data ?? [];
  const groups = groupsRes.data ?? [];
  const profiles = profilesRes.data ?? [];

  const groupNameById = new Map(groups.map((group) => [group.id, group.name]));
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const createdByName = new Map(profiles.map((profile) => [profile.id, profile.full_name]));

  // Usos (redenções) e e-mails do Auth apenas na aba Chaves.
  let redemptionRows: RawRedemptionRow[] = [];
  if (aba === "chaves") {
    const { data: redemptionData } = await ctx.supabase
      .from("access_key_redemptions")
      .select("access_key_id, profile_id, redeemed_at")
      .order("redeemed_at", { ascending: false });
    redemptionRows = (redemptionData ?? []) as RawRedemptionRow[];
  }

  const authEmails = redemptionRows.length > 0 ? await loadAuthEmails() : new Map<string, string | null>();

  const redemptionCount = new Map<string, number>();
  const redemptionsByKey = new Map<string, RawRedemptionRow[]>();
  for (const row of redemptionRows) {
    redemptionCount.set(row.access_key_id, (redemptionCount.get(row.access_key_id) ?? 0) + 1);
    const list = redemptionsByKey.get(row.access_key_id) ?? [];
    list.push(row);
    redemptionsByKey.set(row.access_key_id, list);
  }

  const nowMs = currentTimeMs();
  const allKeys: AdminAccessKeyRow[] = rawKeys.map((key) => {
    const uses = redemptionCount.get(key.id) ?? 0;
    let keyStatus: AccessKeyStatus;
    if (key.revoked_at) {
      keyStatus = "revogada";
    } else if (new Date(key.expires_at).getTime() <= nowMs) {
      keyStatus = "expirada";
    } else if (key.max_uses !== null && uses >= key.max_uses) {
      keyStatus = "esgotada";
    } else {
      keyStatus = "ativa";
    }

    const redemptions: KeyRedemptionRow[] = (redemptionsByKey.get(key.id) ?? []).map((row) => {
      const profile = profileById.get(row.profile_id);
      return {
        profileId: row.profile_id,
        profileName: profile?.full_name ?? "Usuário removido",
        email: authEmails.get(row.profile_id) ?? null,
        groupName: profile?.group_id ? groupNameById.get(profile.group_id) ?? null : null,
        redeemedAt: row.redeemed_at,
      };
    });

    return {
      id: key.id,
      codePrefix: key.code_prefix,
      type: key.group_id ? "grupo" : "admin",
      groupName: key.group_id ? groupNameById.get(key.group_id) ?? null : null,
      uses,
      maxUses: key.max_uses,
      expiresAt: key.expires_at,
      status: keyStatus,
      createdByName: key.created_by ? createdByName.get(key.created_by) ?? null : null,
      createdAt: key.created_at,
      redemptions,
    };
  });

  // Ordenação: ativas primeiro, depois created_at DESC.
  const sortedKeys = [...allKeys].sort((a, b) => {
    const aOrder = a.status === "ativa" ? 0 : 1;
    const bOrder = b.status === "ativa" ? 0 : 1;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const tipoScoped = tipo ? sortedKeys.filter((key) => key.type === tipo) : sortedKeys;
  const counts: Record<StatusFilter, number> = {
    ativa: tipoScoped.filter((key) => key.status === "ativa").length,
    expirada: tipoScoped.filter((key) => key.status === "expirada").length,
    esgotada: tipoScoped.filter((key) => key.status === "esgotada").length,
    revogada: tipoScoped.filter((key) => key.status === "revogada").length,
    todas: tipoScoped.length,
  };

  const filteredKeys = status === "todas" ? tipoScoped : tipoScoped.filter((key) => key.status === status);
  const totalPages = Math.max(1, Math.ceil(filteredKeys.length / PAGE_SIZE));
  const safePage = Math.min(pagina, totalPages);
  const pageKeys = filteredKeys.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const groupOptions: KeyGroupOption[] = groups.map((group) => ({ id: group.id, name: group.name }));

  // Contagens da aba Grupos (inclui chaves históricas/revogadas).
  const userCountByGroup = new Map<string, number>();
  for (const profile of profiles) {
    if (!profile.group_id) continue;
    userCountByGroup.set(profile.group_id, (userCountByGroup.get(profile.group_id) ?? 0) + 1);
  }
  const keyCountByGroup = new Map<string, number>();
  for (const key of rawKeys) {
    if (!key.group_id) continue;
    keyCountByGroup.set(key.group_id, (keyCountByGroup.get(key.group_id) ?? 0) + 1);
  }
  const groupRows: AdminGroupRow[] = groups.map((group) => ({
    id: group.id,
    name: group.name,
    slug: group.slug,
    description: group.description,
    userCount: userCountByGroup.get(group.id) ?? 0,
    keyCount: keyCountByGroup.get(group.id) ?? 0,
  }));

  function statusHref(key: StatusFilter): string {
    return withQuery("/admin/chaves", {
      status: key === "ativa" ? null : key,
      tipo: tipo || null,
    });
  }

  function tipoHref(value: TypeFilter): string {
    return withQuery("/admin/chaves", {
      status: status === "ativa" ? null : status,
      tipo: value || null,
    });
  }

  function pageHref(target: number): string {
    return withQuery("/admin/chaves", {
      status: status === "ativa" ? null : status,
      tipo: tipo || null,
      pagina: target > 1 ? String(target) : null,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Sistema"
        title="Chaves e grupos"
        description="Gere e revogue chaves de acesso e mantenha os grupos de usuários. O código de uma chave é exibido uma única vez; o banco guarda apenas o hash SHA-256 e o prefixo."
      />

      <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Seções de chaves e grupos">
        <AdminFilterLink href="/admin/chaves" active={aba === "chaves"}>
          <i className="bi bi-key" aria-hidden="true" /> Chaves ({rawKeys.length})
        </AdminFilterLink>
        <AdminFilterLink href="/admin/chaves?aba=grupos" active={aba === "grupos"}>
          <i className="bi bi-collection" aria-hidden="true" /> Grupos ({groups.length})
        </AdminFilterLink>
      </nav>

      {keysRes.error ? (
        <div className="ct-alert ct-alert-error flex flex-wrap items-center justify-between gap-2" role="alert">
          <span className="flex items-start gap-2">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>Não foi possível carregar as chaves agora. Tente atualizar a página.</span>
          </span>
          <a href="/admin/chaves" className="btn-ghost btn-sm">
            <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Tentar novamente
          </a>
        </div>
      ) : null}

      {aba === "chaves" ? (
        <>
          <div className="flex flex-col gap-3">
            <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar chaves por status">
              {STATUS_TABS.map((tab) => (
                <AdminFilterLink key={tab.key} href={statusHref(tab.key)} active={status === tab.key}>
                  {tab.label} ({counts[tab.key]})
                </AdminFilterLink>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por tipo de chave">
              <span className="mr-1 font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">
                Tipo:
              </span>
              <a
                href={tipoHref("")}
                className={tipo === "" ? "pill pill-alt" : "pill"}
                aria-current={tipo === "" ? "page" : undefined}
              >
                Todos
              </a>
              <a
                href={tipoHref("grupo")}
                className={tipo === "grupo" ? "pill pill-alt" : "pill"}
                aria-current={tipo === "grupo" ? "page" : undefined}
              >
                Grupo
              </a>
              <a
                href={tipoHref("admin")}
                className={tipo === "admin" ? "pill pill-alt" : "pill"}
                aria-current={tipo === "admin" ? "page" : undefined}
              >
                Admin
              </a>
              <span className="ml-auto text-xs text-[var(--text-subtle)]">
                {filteredKeys.length} {filteredKeys.length === 1 ? "chave encontrada" : "chaves encontradas"}
              </span>
            </div>
          </div>

          <KeysManager keys={pageKeys} groups={groupOptions} />

          {totalPages > 1 ? (
            <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Paginação de chaves">
              <p className="text-xs text-[var(--text-subtle)]">
                Página {safePage} de {totalPages} · {PAGE_SIZE} por página
              </p>
              <div className="flex items-center gap-2">
                {safePage > 1 ? (
                  <a href={pageHref(safePage - 1)} className="btn-ghost btn-sm">
                    <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
                  </a>
                ) : (
                  <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                    <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
                  </span>
                )}
                {safePage < totalPages ? (
                  <a href={pageHref(safePage + 1)} className="btn-ghost btn-sm">
                    Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                    Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
                  </span>
                )}
              </div>
            </nav>
          ) : null}
        </>
      ) : (
        <GroupsManager groups={groupRows} />
      )}
    </div>
  );
}

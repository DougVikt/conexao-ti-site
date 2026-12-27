import type { Metadata } from "next";
import Link from "next/link";
import { AdminFilterLink, AdminPageHeader } from "@/components/admin/admin-ui";
import { UsersManager, type AdminGroupOption, type AdminUserRow } from "@/components/admin/users-manager";
import { MODULES } from "@/lib/auth/permissions";
import { requireSuperAdminPage } from "@/lib/auth/permissions-server";
import { profileTypeLabel } from "@/lib/profile-labels";
import { PRIVATE_METADATA } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { withQuery } from "@/lib/url";
import type { AdminModule, ProfileStatus, ProfileType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Usuários — Admin Conexão TI" };

const STATUS_TABS: { key: "todos" | ProfileStatus; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "pendente", label: "Pendentes" },
  { key: "ativo", label: "Ativos" },
  { key: "inativo", label: "Inativos" },
];

const PROFILE_OPTIONS: ProfileType[] = ["user", "admin", "super_admin"];
const PAGE_SIZE = 50;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AuthUserInfo {
  email: string | null;
  emailConfirmedAt: string | null;
  lastSignInAt: string | null;
}

async function loadAuthUsers(): Promise<{ available: boolean; map: Map<string, AuthUserInfo> }> {
  const map = new Map<string, AuthUserInfo>();
  try {
    const admin = createAdminClient();
    let page = 1;
    let lastPage = 1;
    do {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return { available: false, map };
      for (const user of data.users) {
        map.set(user.id, {
          email: user.email ?? null,
          emailConfirmedAt: user.email_confirmed_at ?? null,
          lastSignInAt: user.last_sign_in_at ?? null,
        });
      }
      lastPage = data.lastPage ?? page;
      page += 1;
    } while (page <= lastPage && page <= 50);
    return { available: true, map };
  } catch {
    return { available: false, map };
  }
}

export default async function AdminUsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireSuperAdminPage("/admin/usuarios");
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

  const rawStatus = first(params.status);
  const status: "todos" | ProfileStatus = STATUS_TABS.some((tab) => tab.key === rawStatus)
    ? (rawStatus as "todos" | ProfileStatus)
    : "todos";
  const rawPerfil = first(params.perfil);
  const perfil = PROFILE_OPTIONS.includes(rawPerfil as ProfileType) ? (rawPerfil as ProfileType) : "";
  const rawGrupo = first(params.grupo);
  const q = first(params.q).trim().slice(0, 100);
  const rawId = first(params.id).trim();
  const idFilter = UUID_RE.test(rawId) ? rawId : "";
  const parsedPage = Number.parseInt(first(params.pagina), 10);
  const pagina = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const [{ data: profileData, error: profilesError }, { data: groupData }] = await Promise.all([
    ctx.supabase
      .from("profiles")
      .select("id, full_name, profile_type, group_id, status, approved_by, approved_at, created_at")
      .order("created_at", { ascending: false }),
    ctx.supabase.from("groups").select("id, name").order("name", { ascending: true }),
  ]);

  const groups: AdminGroupOption[] = (groupData ?? []).map((group) => ({ id: group.id, name: group.name }));
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));
  const allProfiles = profileData ?? [];

  const auth = await loadAuthUsers();
  const pendingAdminsCount = allProfiles.filter(
    (profile) => profile.profile_type === "admin" && profile.status === "pendente",
  ).length;
  const activeSuperAdmins = allProfiles.filter(
    (profile) => profile.profile_type === "super_admin" && profile.status === "ativo",
  ).length;
  const profileNames = new Map(allProfiles.map((profile) => [profile.id, profile.full_name]));

  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  // Filtros combinados (todos exceto o status, que vira abas com contagem exata).
  const base = allProfiles.filter((profile) => {
    if (perfil && profile.profile_type !== perfil) return false;
    if (rawGrupo && profile.group_id !== rawGrupo) return false;
    if (idFilter && profile.id !== idFilter) return false;
    if (q) {
      const email = auth.map.get(profile.id)?.email ?? "";
      if (!normalize(`${profile.full_name} ${email}`).includes(normalize(q))) return false;
    }
    return true;
  });

  const counts: Record<"todos" | ProfileStatus, number> = {
    todos: base.length,
    pendente: base.filter((profile) => profile.status === "pendente").length,
    ativo: base.filter((profile) => profile.status === "ativo").length,
    inativo: base.filter((profile) => profile.status === "inativo").length,
  };

  const filtered = status === "todos" ? base : base.filter((profile) => profile.status === status);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pagina, totalPages);
  const pageProfiles = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Módulos com alguma ação liberada para os admins exibidos na página.
  const adminIds = pageProfiles.filter((profile) => profile.profile_type === "admin").map((profile) => profile.id);
  const modulesByAdmin = new Map<string, string[]>();
  if (adminIds.length > 0) {
    try {
      const { data: permissionRows } = await ctx.supabase
        .from("admin_permissions")
        .select("profile_id, module, can_create, can_update, can_delete")
        .in("profile_id", adminIds);
      for (const row of permissionRows ?? []) {
        if (!(row.can_create || row.can_update || row.can_delete)) continue;
        const list = modulesByAdmin.get(row.profile_id) ?? [];
        const label = MODULES[row.module as AdminModule]?.label ?? row.module;
        if (!list.includes(label)) list.push(label);
        modulesByAdmin.set(row.profile_id, list);
      }
    } catch {
      // Sem resumo de permissões: detalhes mostram "Nenhuma permissão atribuída".
    }
  }

  const rows: AdminUserRow[] = pageProfiles.map((profile) => {
    const authInfo = auth.map.get(profile.id);
    return {
      id: profile.id,
      fullName: profile.full_name,
      email: authInfo?.email ?? null,
      profileType: profile.profile_type,
      groupId: profile.group_id,
      groupName: profile.group_id ? groupNames.get(profile.group_id) ?? null : null,
      status: profile.status,
      approvedByName: profile.approved_by ? profileNames.get(profile.approved_by) ?? null : null,
      approvedAt: profile.approved_at,
      createdAt: profile.created_at,
      emailConfirmed: Boolean(authInfo?.emailConfirmedAt),
      emailConfirmedAt: authInfo?.emailConfirmedAt ?? null,
      lastSignInAt: authInfo?.lastSignInAt ?? null,
      permissionModules: modulesByAdmin.get(profile.id) ?? [],
      isSelf: profile.id === ctx.profile.id,
      isLastActiveSuperAdmin:
        profile.profile_type === "super_admin" && profile.status === "ativo" && activeSuperAdmins <= 1,
    };
  });

  const preservedFilters = {
    perfil: perfil || null,
    grupo: rawGrupo || null,
    q: q || null,
    id: idFilter || null,
  };
  const currentParams = {
    status: status === "todos" ? null : status,
    ...preservedFilters,
  };

  function tabHref(key: "todos" | ProfileStatus): string {
    return withQuery("/admin/usuarios", { status: key === "todos" ? null : key, ...preservedFilters });
  }

  function pageHref(target: number): string {
    return withQuery("/admin/usuarios", { ...currentParams, pagina: target > 1 ? String(target) : null });
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Sistema"
        title="Usuários"
        description="Aprove administradores pendentes, inative, reative e ajuste o perfil das contas. E-mail, confirmação e último acesso vêm do Supabase Auth (Admin API, somente servidor)."
        actions={
          <>
            <Link href="/admin/chaves?aba=grupos" className="btn-cta-secondary btn-sm">
              <i className="bi bi-collection" aria-hidden="true" /> Gerenciar grupos
            </Link>
            <Link href="/admin/auditoria?entidade=profiles" className="btn-ghost btn-sm">
              <i className="bi bi-clock-history" aria-hidden="true" /> Ver auditoria
            </Link>
          </>
        }
      />

      {pendingAdminsCount > 0 ? (
        <div className="ct-alert ct-alert-warn flex flex-wrap items-center justify-between gap-2" role="status">
          <span className="flex items-start gap-2">
            <i className="bi bi-person-exclamation mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {pendingAdminsCount === 1
                ? "1 administrador aguardando aprovação"
                : `${pendingAdminsCount} administradores aguardando aprovação`}
            </span>
          </span>
          <Link href="/admin/usuarios?status=pendente&perfil=admin" className="btn-cta-primary btn-sm">
            Ver pendentes <i className="bi bi-arrow-right-short" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {!auth.available ? (
        <div className="ct-alert ct-alert-warn flex items-start gap-2" role="note">
          <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Não foi possível consultar o Supabase Auth agora. E-mails, confirmação de e-mail e último acesso podem
            aparecer indisponíveis; as demais ações continuam funcionando.
          </span>
        </div>
      ) : null}

      {profilesError ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>Não foi possível carregar os usuários. Atualize a página para tentar novamente.</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav className="ct-tabs flex flex-wrap gap-1.5" aria-label="Filtrar por status">
            {STATUS_TABS.map((tab) => (
              <AdminFilterLink key={tab.key} href={tabHref(tab.key)} active={status === tab.key}>
                {tab.label} ({counts[tab.key]})
              </AdminFilterLink>
            ))}
          </nav>
          <p className="text-xs text-[var(--text-subtle)]">
            {filtered.length} {filtered.length === 1 ? "usuário encontrado" : "usuários encontrados"}
          </p>
        </div>

        <form method="get" action="/admin/usuarios" className="ct-card ct-card-pad flex flex-col gap-3">
          {status !== "todos" ? <input type="hidden" name="status" value={status} /> : null}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filtro-q" className="ct-label">
                Buscar (nome ou e-mail)
              </label>
              <input
                id="filtro-q"
                name="q"
                type="search"
                defaultValue={q}
                className="ct-input"
                placeholder="Ex.: Maria ou maria@email.com"
              />
            </div>
            <div>
              <label htmlFor="filtro-perfil" className="ct-label">
                Perfil
              </label>
              <select id="filtro-perfil" name="perfil" defaultValue={perfil} className="ct-select">
                <option value="">Todos</option>
                {PROFILE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {profileTypeLabel(option)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filtro-grupo" className="ct-label">
                Grupo
              </label>
              <select id="filtro-grupo" name="grupo" defaultValue={rawGrupo} className="ct-select">
                <option value="">Todos</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filtro-id" className="ct-label">
                UUID exato
              </label>
              <input
                id="filtro-id"
                name="id"
                defaultValue={idFilter}
                className="ct-input font-code text-xs"
                placeholder="Registro exato (opcional)"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-cta-primary btn-sm">
              <i className="bi bi-funnel" aria-hidden="true" /> Aplicar filtros
            </button>
            <Link href="/admin/usuarios" className="btn-ghost btn-sm">
              <i className="bi bi-x-circle" aria-hidden="true" /> Limpar filtros
            </Link>
            {idFilter ? (
              <span className="text-xs text-[var(--text-subtle)]">
                Filtrando pelo UUID <span className="font-code">{idFilter}</span>
              </span>
            ) : null}
          </div>
        </form>
      </div>

      <UsersManager users={rows} groups={groups} />

      {totalPages > 1 ? (
        <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Paginação de usuários">
          <p className="text-xs text-[var(--text-subtle)]">
            Página {safePage} de {totalPages}
          </p>
          <div className="flex items-center gap-2">
            {safePage > 1 ? (
              <Link href={pageHref(safePage - 1)} className="btn-ghost btn-sm">
                <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
              </Link>
            ) : (
              <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                <i className="bi bi-chevron-left" aria-hidden="true" /> Anterior
              </span>
            )}
            {safePage < totalPages ? (
              <Link href={pageHref(safePage + 1)} className="btn-ghost btn-sm">
                Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
              </Link>
            ) : (
              <span className="btn-ghost btn-sm pointer-events-none opacity-40">
                Próxima <i className="bi bi-chevron-right" aria-hidden="true" />
              </span>
            )}
          </div>
        </nav>
      ) : null}
    </div>
  );
}

import type { AdminModule, ProfileType } from "@/types/database";

export const ADMIN_MODULES: readonly AdminModule[] = [
  "posts",
  "projects",
  "courses",
  "complementary_courses",
  "library",
  "calendar",
  "notices",
  "team_members",
  "questions",
  "channels",
  "support",
  "forum",
] as const;

export const ADMIN_ACTIONS = ["create", "update", "delete"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

export interface ModulePermission {
  create: boolean;
  update: boolean;
  delete: boolean;
}

export type PermissionsMap = Record<AdminModule, ModulePermission>;

export type ModuleGroupKey = "geral" | "conteudo" | "estudos" | "comunidade" | "sistema";

export interface ModuleDefinition {
  key: AdminModule;
  label: string;
  description: string;
  href: string;
  icon: string;
  group: ModuleGroupKey;
}

export const ADMIN_ACTION_LABELS: Record<AdminAction, string> = {
  create: "Criar",
  update: "Editar",
  delete: "Excluir",
};

export const MODULE_GROUPS: { key: ModuleGroupKey; label: string; modules: AdminModule[] }[] = [
  { key: "conteudo", label: "Conteúdo", modules: ["posts", "channels", "projects", "team_members"] },
  {
    key: "estudos",
    label: "Estudos",
    modules: ["courses", "complementary_courses", "library"],
  },
  { key: "comunidade", label: "Comunidade", modules: ["notices", "questions", "support", "forum"] },
  // O calendário tem grupo próprio na matriz de permissões (seção 6.5.6.2).
  { key: "geral", label: "Calendário", modules: ["calendar"] },
];

export const MODULES: Record<AdminModule, ModuleDefinition> = {
  posts: {
    key: "posts",
    label: "Posts",
    description: "Publicações da home e do blog (máx. 50 ativos).",
    href: "/admin/posts",
    icon: "bi-file-earmark-richtext",
    group: "conteudo",
  },
  channels: {
    key: "channels",
    label: "Canais",
    description: "Canais sociais exibidos na home.",
    href: "/admin/canais",
    icon: "bi-broadcast-pin",
    group: "conteudo",
  },
  projects: {
    key: "projects",
    label: "Projetos",
    description: "Projetos da comunidade validados pelo GitHub.",
    href: "/admin/projetos",
    icon: "bi-diagram-3",
    group: "conteudo",
  },
  team_members: {
    key: "team_members",
    label: "Equipe / ADMs",
    description: "Equipe exibida em /adms e fotos reais.",
    href: "/admin/equipe",
    icon: "bi-people",
    group: "conteudo",
  },
  courses: {
    key: "courses",
    label: "Cursos",
    description: "Guia de cursos de graduação e grades curriculares.",
    href: "/admin/cursos",
    icon: "bi-mortarboard",
    group: "estudos",
  },
  complementary_courses: {
    key: "complementary_courses",
    label: "Cursos complementares",
    description: "Curadoria de cursos livres e recursos.",
    href: "/admin/cursos-complementares",
    icon: "bi-laptop",
    group: "estudos",
  },
  library: {
    key: "library",
    label: "Biblioteca",
    description: "Itens e arquivos da biblioteca (Backblaze B2).",
    href: "/admin/biblioteca",
    icon: "bi-journal-bookmark",
    group: "estudos",
  },
  notices: {
    key: "notices",
    label: "Avisos",
    description: "Avisos com expiração obrigatória (TTL).",
    href: "/admin/avisos",
    icon: "bi-megaphone",
    group: "comunidade",
  },
  questions: {
    key: "questions",
    label: "Dúvidas",
    description: "Perguntas da comunidade e categorias do FAQ.",
    href: "/admin/perguntas",
    icon: "bi-patch-question",
    group: "comunidade",
  },
  calendar: {
    key: "calendar",
    label: "Calendário",
    description: "Eventos globais do calendário acadêmico.",
    href: "/admin/calendario",
    icon: "bi-calendar3",
    group: "geral",
  },
  support: {
    key: "support",
    label: "Suporte e feedback",
    description:
      "Mensagens de suporte e feedback enviadas pelos membros (qualquer ação libera a leitura; editar = responder/status; excluir = excluir).",
    href: "/admin/suporte",
    icon: "bi-life-preserver",
    group: "comunidade",
  },
  forum: {
    key: "forum",
    label: "Fórum",
    description:
      "Moderação do fórum: qualquer ação libera o painel, denúncias e histórico; criar = tópicos em fóruns só equipe; editar = moderar, advertir e resolver denúncias; excluir = excluir definitivamente.",
    href: "/admin/forum",
    icon: "bi-chat-square-text",
    group: "comunidade",
  },
};

export function emptyPermissions(): PermissionsMap {
  return ADMIN_MODULES.reduce((acc, module) => {
    acc[module] = { create: false, update: false, delete: false };
    return acc;
  }, {} as PermissionsMap);
}

export interface AdminPermissionRow {
  module: AdminModule;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

export function permissionsFromRows(rows: AdminPermissionRow[]): PermissionsMap {
  const map = emptyPermissions();
  for (const row of rows) {
    if (row.module in map) {
      map[row.module] = {
        create: Boolean(row.can_create),
        update: Boolean(row.can_update),
        delete: Boolean(row.can_delete),
      };
    }
  }
  return map;
}

/** Super Admin sempre pode; admin padrão precisa da ação marcada. */
export function canPerform(
  profileType: ProfileType,
  permissions: PermissionsMap,
  module: AdminModule,
  action: AdminAction,
): boolean {
  if (profileType === "super_admin") return true;
  if (profileType !== "admin") return false;
  return Boolean(permissions[module]?.[action]);
}

/** Acesso de leitura ao módulo no painel = ao menos uma ação liberada. */
export function canAccessModule(profileType: ProfileType, permissions: PermissionsMap, module: AdminModule): boolean {
  if (profileType === "super_admin") return true;
  if (profileType !== "admin") return false;
  const entry = permissions[module];
  return Boolean(entry && (entry.create || entry.update || entry.delete));
}

export function hasAnyModule(profileType: ProfileType, permissions: PermissionsMap): boolean {
  if (profileType === "super_admin") return true;
  return ADMIN_MODULES.some((module) => canAccessModule(profileType, permissions, module));
}

export function enabledModuleCount(permissions: PermissionsMap): number {
  return ADMIN_MODULES.filter((module) => {
    const p = permissions[module];
    return p && (p.create || p.update || p.delete);
  }).length;
}

export function permissionRowsFromMap(profileId: string, map: PermissionsMap, createdBy?: string) {
  return ADMIN_MODULES.filter((module) => {
    const p = map[module];
    return p && (p.create || p.update || p.delete);
  }).map((module) => ({
    profile_id: profileId,
    module,
    can_create: map[module].create,
    can_update: map[module].update,
    can_delete: map[module].delete,
    created_by: createdBy ?? null,
  }));
}

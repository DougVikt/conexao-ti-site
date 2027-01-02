import { MODULES, canAccessModule, type PermissionsMap } from "@/lib/auth/permissions";
import type { AdminModule, ProfileType } from "@/types/database";
import type { ShellBadge, ShellNavGroup } from "./types";

export interface NavBadges {
  unreadNotices: number;
  pendingQuestions: number;
  pendingSupport: number;
  pendingAdmins: number;
  unreadForumNotifications: number;
  openForumReports: number;
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export function bellBadge(count: number): ShellBadge {
  return {
    count,
    kind: "bell",
    label: count === 1 ? "Avisos: 1 não lido" : `Avisos: ${count} não lidos`,
  };
}

export function pendingQuestionsBadge(count: number): ShellBadge {
  return {
    count,
    kind: "pending",
    label: `${count} ${plural(count, "pergunta aguardando", "perguntas aguardando")} resposta`,
  };
}

export function pendingSupportBadge(count: number): ShellBadge {
  return {
    count,
    kind: "pending",
    label: `${count} ${plural(count, "mensagem de suporte aguardando", "mensagens de suporte aguardando")} atendimento`,
  };
}

export function pendingAdminsBadge(count: number): ShellBadge {
  return {
    count,
    kind: "pending",
    label: `${count} ${plural(count, "administrador pendente", "administradores pendentes")} de aprovação`,
  };
}

export function unreadForumBadge(count: number): ShellBadge {
  return {
    count,
    kind: "pending",
    label: `Fórum: ${count} ${plural(count, "notificação não lida", "notificações não lidas")}`,
  };
}

export function openForumReportsBadge(count: number): ShellBadge {
  return {
    count,
    kind: "pending",
    label: `Fórum: ${count} ${plural(count, "denúncia aberta", "denúncias abertas")}`,
  };
}

/** Navegação contextual da área de membro (seção 6.3-A). */
export function buildMemberNav(input: {
  isAdmin: boolean;
  badges: NavBadges;
  /** Destino do item de suporte: admin com módulo `support` vai direto à gestão. */
  supportHref?: "/contato" | "/admin/suporte";
}): ShellNavGroup[] {
  const { isAdmin, badges } = input;
  const supportHref = input.supportHref ?? "/contato";
  const managesSupport = supportHref === "/admin/suporte";
  const groups: ShellNavGroup[] = [
    {
      label: "Meu espaço",
      items: [
        { href: "/inicio", label: "Início", icon: "bi-house-door", exact: true },
        {
          href: "/inicio/avisos",
          label: "Avisos",
          icon: "bi-bell",
          badge: badges.unreadNotices > 0 ? bellBadge(badges.unreadNotices) : undefined,
        },
        { href: "/inicio/biblioteca", label: "Biblioteca", icon: "bi-journal-bookmark" },
        { href: "/inicio/calendario", label: "Calendário", icon: "bi-calendar3" },
        { href: "/inicio/duvidas", label: "Dúvidas", icon: "bi-patch-question" },
        {
          href: "/inicio/forum",
          label: "Fórum",
          icon: "bi-chat-square-text",
          badge: badges.unreadForumNotifications > 0 ? unreadForumBadge(badges.unreadForumNotifications) : undefined,
        },
      ],
    },
    {
      label: "Explorar",
      items: [
        { href: "/inicio/cursos", label: "Cursos", icon: "bi-mortarboard" },
        { href: "/inicio/cursos-complementares", label: "Cursos complementares", icon: "bi-laptop" },
        { href: "/inicio/projetos-comunidade", label: "Projetos da comunidade", icon: "bi-diagram-3" },
        { href: "/inicio/adms", label: "ADMs", icon: "bi-people" },
      ],
    },
    {
      label: "Configurações",
      items: [
        { href: "/inicio/configuracoes", label: "Configurações", icon: "bi-gear" },
        {
          href: supportHref,
          label: managesSupport ? "Suporte e feedback" : "Contato e suporte",
          icon: "bi-life-preserver",
        },
      ],
    },
  ];
  if (isAdmin) {
    groups.push({
      label: "Administração",
      items: [{ href: "/admin", label: "Painel admin", icon: "bi-speedometer2" }],
    });
  }
  return groups;
}

const ADMIN_MODULE_ORDER: AdminModule[] = [
  "posts",
  "channels",
  "projects",
  "team_members",
  "courses",
  "complementary_courses",
  "library",
  "notices",
  "questions",
  "support",
  "forum",
  "calendar",
];

/** Navegação contextual da área administrativa (seção 6.3-B). */
export function buildAdminNav(input: {
  profileType: ProfileType;
  permissions: PermissionsMap;
  badges: NavBadges;
}): ShellNavGroup[] {
  const { profileType, permissions, badges } = input;
  const can = (module: AdminModule) => canAccessModule(profileType, permissions, module);

  const generalItems: ShellNavGroup["items"] = [
    { href: "/admin", label: "Home", icon: "bi-speedometer2", exact: true },
  ];
  if (can("calendar")) {
    const def = MODULES.calendar;
    generalItems.push({ href: def.href, label: def.label, icon: def.icon });
  }

  const contentItems: ShellNavGroup["items"] = [];
  for (const moduleKey of ADMIN_MODULE_ORDER) {
    if (!can(moduleKey)) continue;
    const def = MODULES[moduleKey];
    contentItems.push({
      href: def.href,
      label: def.label,
      icon: def.icon,
      badge:
        moduleKey === "questions" && badges.pendingQuestions > 0
          ? pendingQuestionsBadge(badges.pendingQuestions)
          : moduleKey === "support" && badges.pendingSupport > 0
            ? pendingSupportBadge(badges.pendingSupport)
            : moduleKey === "forum" && badges.openForumReports > 0
              ? openForumReportsBadge(badges.openForumReports)
              : undefined,
    });
  }

  const groups: ShellNavGroup[] = [
    { label: "Geral", items: generalItems },
    {
      label: "Conteúdo",
      items: contentItems.filter((item) => ["/admin/posts", "/admin/canais", "/admin/projetos", "/admin/equipe"].includes(item.href)),
    },
    {
      label: "Estudos",
      items: contentItems.filter((item) =>
        ["/admin/cursos", "/admin/cursos-complementares", "/admin/biblioteca"].includes(item.href),
      ),
    },
    {
      label: "Comunidade",
      items: contentItems.filter((item) =>
        ["/admin/avisos", "/admin/perguntas", "/admin/suporte", "/admin/forum"].includes(item.href),
      ),
    },
  ].filter((group) => group.items.length > 0);

  if (profileType === "super_admin") {
    groups.push({
      label: "Sistema",
      items: [
        {
          href: "/admin/usuarios",
          label: "Usuários",
          icon: "bi-people",
          badge: badges.pendingAdmins > 0 ? pendingAdminsBadge(badges.pendingAdmins) : undefined,
        },
        { href: "/admin/permissoes", label: "Permissões", icon: "bi-shield-lock" },
        { href: "/admin/chaves", label: "Chaves e grupos", icon: "bi-key" },
        { href: "/admin/auditoria", label: "Auditoria", icon: "bi-clipboard-data" },
      ],
    });
  }

  return groups;
}

export function displayBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

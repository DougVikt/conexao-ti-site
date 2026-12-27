export type ShellBadgeKind = "bell" | "pending";

export interface ShellBadge {
  count: number;
  kind: ShellBadgeKind;
  /** Rótulo acessível, ex.: "Avisos: 3 não lidos" ou "2 perguntas aguardando resposta". */
  label: string;
}

export interface ShellNavItem {
  href: string;
  label: string;
  icon: string;
  /** Ativo somente na rota exata (ex.: /inicio e /admin). */
  exact?: boolean;
  badge?: ShellBadge;
}

export interface ShellNavGroup {
  label: string;
  items: ShellNavItem[];
}

export interface ShellProfile {
  fullName: string;
  avatarUrl: string;
}

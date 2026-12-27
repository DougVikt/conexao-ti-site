"use client";

import type { ShellNavGroup } from "./types";
import { NavGroups, ShellFooter } from "./nav-groups";

interface SidebarProps {
  area: "member" | "admin";
  groups: ShellNavGroup[];
  unreadNotices: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

/** Sidebar fixa à direita no desktop, recolhível (preferência em localStorage). */
export function Sidebar({ area, groups, unreadNotices, collapsed, onToggleCollapse }: SidebarProps) {
  const title = area === "admin" ? "Painel admin" : "Área do membro";
  return (
    <aside
      className={`app-sidebar${collapsed ? " is-collapsed" : ""}`}
      aria-label={title}
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div className="app-sidebar__head">
        <span className="app-sidebar__title">{title}</span>
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          <i className={`bi ${collapsed ? "bi-chevron-double-left" : "bi-chevron-double-right"}`} aria-hidden="true" />
        </button>
      </div>

      <div className="app-sidebar__body">
        <NavGroups groups={groups} collapsed={collapsed} />
      </div>

      <div className="app-sidebar__footer">
        <ShellFooter area={area} unreadNotices={unreadNotices} collapsed={collapsed} />
      </div>
    </aside>
  );
}

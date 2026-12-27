"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { bellBadge, displayBadgeCount } from "./nav-config";
import type { ShellBadge, ShellNavGroup } from "./types";

export function isNavItemActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavBadge({ badge, collapsed }: { badge: ShellBadge; collapsed: boolean }) {
  if (badge.count <= 0) return null;
  const text = displayBadgeCount(badge.count);
  if (badge.kind === "bell") {
    return (
      <span
        className={`badge-count${collapsed ? "" : " badge-count--inline"}`}
        aria-label={badge.label}
        title={badge.label}
      >
        {text}
      </span>
    );
  }
  return (
    <span className="badge-pending" aria-label={badge.label} title={badge.label}>
      {text}
    </span>
  );
}

/** Lista de grupos/itens da sidebar (reutilizada no drawer mobile). */
export function NavGroups({ groups, collapsed = false }: { groups: ShellNavGroup[]; collapsed?: boolean }) {
  const pathname = usePathname() ?? "";
  return (
    <>
      {groups.map((group) => (
        <div key={group.label}>
          <p className="sidebar-group-label">{group.label}</p>
          <nav className="sidebar-nav" aria-label={group.label}>
            {group.items.map((item) => {
              const active = isNavItemActive(pathname, item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="sidebar-link"
                  aria-current={active ? "page" : undefined}
                  aria-label={item.badge && item.badge.kind === "bell" ? item.badge.label : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <i className={`bi ${item.icon}`} aria-hidden="true" />
                  <span className="sidebar-link__label">{item.label}</span>
                  {item.badge ? <NavBadge badge={item.badge} collapsed={collapsed} /> : null}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </>
  );
}

/** Rodapé da sidebar/drawer: membro só tem Sair; admin tem Minha área + sino + Sair. */
export function ShellFooter({
  area,
  unreadNotices,
  collapsed = false,
}: {
  area: "member" | "admin";
  unreadNotices: number;
  collapsed?: boolean;
}) {
  const pathname = usePathname() ?? "";
  if (area === "member") {
    return <LogoutButton />;
  }
  const badge = bellBadge(unreadNotices);
  const bellLabel = unreadNotices > 0 ? badge.label : "Avisos";
  return (
    <>
      <Link
        href="/inicio"
        className="sidebar-link"
        aria-current={isNavItemActive(pathname, "/inicio", true) ? "page" : undefined}
        title={collapsed ? "Minha área" : undefined}
      >
        <i className="bi bi-person" aria-hidden="true" />
        <span className="sidebar-link__label">Minha área</span>
      </Link>
      <Link
        href="/inicio/avisos"
        className="sidebar-link"
        aria-label={bellLabel}
        title={collapsed ? bellLabel : undefined}
      >
        <i className="bi bi-bell" aria-hidden="true" />
        <span className="sidebar-link__label">Avisos</span>
        {unreadNotices > 0 ? (
          <span
            className={`badge-count${collapsed ? "" : " badge-count--inline"}`}
            aria-hidden="true"
          >
            {displayBadgeCount(unreadNotices)}
          </span>
        ) : null}
      </Link>
      <LogoutButton />
    </>
  );
}

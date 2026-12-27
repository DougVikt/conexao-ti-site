"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { bellBadge, displayBadgeCount } from "./nav-config";
import { MobileDrawer } from "./mobile-drawer";
import { Sidebar } from "./sidebar";
import type { ShellNavGroup } from "./types";

const COLLAPSED_STORAGE_KEY = "ct-sidebar-collapsed";

interface AppShellProps {
  /** Identidade (avatar + nome) renderizada no servidor e passada como slot. */
  identity: ReactNode;
  memberNav: ShellNavGroup[];
  adminNav: ShellNavGroup[];
  unreadNotices: number;
  children: ReactNode;
}

type Area = "member" | "admin";

function areaFromPathname(pathname: string): Area {
  return pathname === "/admin" || pathname.startsWith("/admin/") ? "admin" : "member";
}

/**
 * Shell único e persistente da área logada: topbar sticky com identidade à
 * esquerda, sidebar à direita no desktop (recolhível), drawer no mobile e
 * navegação contextual membro/admin pelo pathname. Sem `key` por rota.
 */
export function AppShell({ identity, memberNav, adminNav, unreadNotices, children }: AppShellProps) {
  const pathname = usePathname() ?? "/inicio";
  const area = areaFromPathname(pathname);
  const groups = area === "admin" ? adminNav : memberNav;

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const previousPathRef = useRef(pathname);
  const keyboardNavRef = useRef(false);

  // Preferência de sidebar recolhida (localStorage).
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === "1");
    } catch {
      // Sem localStorage: mantém expandida.
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignora falha de storage.
      }
      return next;
    });
  }, []);

  const closeDrawer = useCallback((restoreFocus: boolean) => {
    setDrawerOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => menuButtonRef.current?.focus({ preventScroll: true }), 0);
    }
  }, []);

  // Rastreia se a última interação foi via teclado (foco no título após navegar).
  useEffect(() => {
    const handleKey = () => {
      keyboardNavRef.current = true;
    };
    const handlePointer = () => {
      keyboardNavRef.current = false;
    };
    window.addEventListener("keydown", handleKey, true);
    window.addEventListener("pointerdown", handlePointer, true);
    return () => {
      window.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("pointerdown", handlePointer, true);
    };
  }, []);

  // Ao mudar de rota: fecha o drawer e, em navegação por teclado, foca o título.
  useEffect(() => {
    if (previousPathRef.current === pathname) return;
    previousPathRef.current = pathname;
    setDrawerOpen(false);
    setDrawerOpen(false);
    if (keyboardNavRef.current) {
      window.requestAnimationFrame(() => {
        const main = document.getElementById("conteudo");
        const heading = main?.querySelector<HTMLElement>("h1");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        } else {
          main?.focus({ preventScroll: true });
        }
      });
    }
  }, [pathname]);

  const bell = bellBadge(unreadNotices);

  return (
    <div className="app-shell">
      <div className="app-main-col">
        <header className="app-topbar">
          <div className="app-topbar__left">{identity}</div>
          <div className="app-topbar__actions">
            <Link
              href="/inicio/avisos"
              className="bell-link topbar-bell-mobile"
              aria-label={unreadNotices > 0 ? bell.label : "Avisos"}
            >
              <i className="bi bi-bell" aria-hidden="true" />
              {unreadNotices > 0 ? (
                <span className="badge-count" aria-hidden="true">
                  {displayBadgeCount(unreadNotices)}
                </span>
              ) : null}
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className="topbar-icon-btn topbar-menu-btn"
              aria-label="Abrir menu de navegação"
              aria-expanded={drawerOpen}
              aria-controls="app-mobile-drawer"
              onClick={() => setDrawerOpen(true)}
            >
              <i className="bi bi-list" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main id="conteudo" className="app-content" tabIndex={-1}>
          {children}
        </main>
      </div>

      <Sidebar
        area={area}
        groups={groups}
        unreadNotices={unreadNotices}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
      />

      <MobileDrawer
        open={drawerOpen}
        area={area}
        groups={groups}
        unreadNotices={unreadNotices}
        onClose={closeDrawer}
      />
    </div>
  );
}

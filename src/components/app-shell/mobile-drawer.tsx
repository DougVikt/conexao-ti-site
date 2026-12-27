"use client";

import { useEffect, useRef } from "react";
import type { ShellNavGroup } from "./types";
import { NavGroups, ShellFooter } from "./nav-groups";

interface MobileDrawerProps {
  open: boolean;
  area: "member" | "admin";
  groups: ShellNavGroup[];
  unreadNotices: number;
  /** `restoreFocus` é true quando fechado por Escape/overlay/botão fechar. */
  onClose: (restoreFocus: boolean) => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Drawer de navegação mobile (abre pela direita, overlay, foco preso, Escape). */
export function MobileDrawer({ open, area, groups, unreadNotices, onClose }: MobileDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const title = area === "admin" ? "Painel admin" : "Área do membro";

  useEffect(() => {
    if (!open) return;
    const drawer = drawerRef.current;
    if (!drawer) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getFocusable = () =>
      Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getClientRects().length > 0 && element.getAttribute("aria-hidden") !== "true",
      );

    const focusTimer = window.setTimeout(() => {
      const items = getFocusable();
      const closeButton = drawer.querySelector<HTMLElement>("[data-drawer-close]");
      (closeButton ?? items[0] ?? drawer).focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose(true);
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !drawer.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !drawer.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div
        className="drawer-overlay"
        aria-hidden="true"
        onClick={() => onClose(true)}
      />
      <div
        ref={drawerRef}
        id="app-mobile-drawer"
        className="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        tabIndex={-1}
      >
        <div className="mobile-drawer__head">
          <span className="mobile-drawer__title">{title}</span>
          <button
            type="button"
            className="topbar-icon-btn"
            data-drawer-close
            aria-label="Fechar menu"
            onClick={() => onClose(true)}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="mobile-drawer__body" onClick={(event) => {
          const target = event.target as HTMLElement | null;
          if (target?.closest("a[href]")) onClose(false);
        }}>
          <NavGroups groups={groups} />
        </div>

        <div className="mobile-drawer__footer">
          <ShellFooter area={area} unreadNotices={unreadNotices} />
        </div>
      </div>
    </>
  );
}

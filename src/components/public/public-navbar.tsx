"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PUBLIC_NAV_GROUPS } from "@/lib/site-content";

export interface NavChannel {
  id: string;
  name: string;
  url: string;
  icon: string | null;
}

function channelIcon(icon: string | null): string {
  if (!icon) return "bi-link-45deg";
  return icon.startsWith("bi-") ? icon : `bi-${icon}`;
}

function NavItemLink({
  href,
  icon,
  label,
  current,
  onNavigate,
}: {
  href: string;
  icon?: string;
  label: string;
  current: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      className={current ? "is-current" : undefined}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
    >
      {icon ? <i className={`bi ${icon}`} aria-hidden="true" /> : null}
      {label}
    </Link>
  );
}

/** Navbar pública: logo, dropdowns acessíveis, 3 primeiros canais ativos e CTA de acesso. */
export function PublicNavbar({
  channels,
  account,
}: {
  channels: NavChannel[];
  /** Sessão ativa: troca "Entrar" pelo atalho de volta à área logada. */
  account?: { href: string; label: string } | null;
}) {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const isHome = pathname === "/";

  // Fecha menus ao trocar de rota.
  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  // Fecha dropdown com clique fora ou Escape.
  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Scroll-spy simples nas âncoras da home (#redes / #posts).
  useEffect(() => {
    if (!isHome) {
      setActiveSection(null);
      return;
    }
    const targets = ["redes", "posts"]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (targets.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );
    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
  }, [isHome]);

  function isGroupActive(items: { href: string; label: string }[]): boolean {
    return items.some((item) => {
      if (isHome && (item.href === "/#redes" || item.href === "/#posts")) {
        return activeSection === (item.href === "/#redes" ? "redes" : "posts");
      }
      return item.href === pathname;
    });
  }

  return (
    <nav ref={navRef} className="nav-header py-3" aria-label="Navegação principal">
      <div className="ct-container flex items-center justify-between gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Conexão TI — página inicial">
          <Image
            src="/logo-128.png"
            alt=""
            width={34}
            height={34}
            className="rounded-full object-contain"
            priority
          />
          <span className="font-title text-[1.15rem] font-bold text-white">Conexão TI</span>
        </Link>

        <div className="pub-nav-links">
          {PUBLIC_NAV_GROUPS.map((group) => {
            const isOpen = openMenu === group.label;
            const active = isGroupActive(group.items);
            const menuId = `pub-menu-${group.label.toLowerCase()}`;
            return (
              <div key={group.label} className="pub-nav-dropdown">
                <button
                  type="button"
                  className={`nav-menu-btn ${active ? "is-active" : ""}`}
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  aria-controls={menuId}
                  onClick={() => setOpenMenu((current) => (current === group.label ? null : group.label))}
                >
                  {group.label}
                  <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"} text-[0.7rem]`} aria-hidden="true" />
                </button>
                {isOpen ? (
                  <div id={menuId} className="nav-dropdown">
                    {group.items.map((item) => (
                      <NavItemLink
                        key={item.href}
                        href={item.href}
                        icon={item.icon}
                        label={item.label}
                        current={isHome ? activeSection === (item.href === "/#redes" ? "redes" : item.href === "/#posts" ? "posts" : "") : item.href === pathname}
                        onNavigate={() => setOpenMenu(null)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {channels.map((channel) => (
            <a
              key={channel.id}
              href={channel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-secondary btn-icon pub-nav-social"
              aria-label={channel.name}
              title={channel.name}
            >
              <i className={`bi ${channelIcon(channel.icon)}`} aria-hidden="true" />
            </a>
          ))}
          {account ? (
            <Link href={account.href} className="btn-cta-primary btn-sm">
              <i className="bi bi-person" aria-hidden="true" />
              {account.label}
            </Link>
          ) : (
            <Link href="/login" className="btn-cta-primary btn-sm">
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
              Entrar
            </Link>
          )}
          <button
            type="button"
            className="btn-cta-secondary btn-icon pub-nav-menu-btn"
            aria-expanded={mobileOpen}
            aria-controls="pub-nav-mobile"
            aria-label={mobileOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
            onClick={() => setMobileOpen((current) => !current)}
          >
            <i className={`bi ${mobileOpen ? "bi-x-lg" : "bi-list"}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div id="pub-nav-mobile" className="nav-mobile">
          <div className="ct-container flex flex-col gap-1.5 pb-2">
            {PUBLIC_NAV_GROUPS.map((group) => (
              <div key={group.label} className="flex flex-col gap-0.5">
                <span className="nav-mobile__label">{group.label}</span>
                {group.items.map((item) => (
                  <NavItemLink
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    current={item.href === pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </nav>
  );
}

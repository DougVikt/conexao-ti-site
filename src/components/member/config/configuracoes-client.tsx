"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AccountCard } from "./account-card";
import { AvatarCard, type AvatarOption } from "./avatar-card";
import { ProfileDataCard } from "./profile-data-card";
import { ProjectsManager, type OwnProjectItem } from "./projects-manager";

export type ConfigTabKey = "perfil" | "projetos" | "conta";

const TABS: { key: ConfigTabKey; label: string; icon: string }[] = [
  { key: "perfil", label: "Perfil", icon: "bi-person-badge" },
  { key: "projetos", label: "Meus projetos", icon: "bi-diagram-3" },
  { key: "conta", label: "Conta", icon: "bi-shield-lock" },
];

interface ConfiguracoesClientProps {
  initialTab: ConfigTabKey;
  profile: {
    fullName: string;
    email: string;
    profileType: "user" | "admin" | "super_admin";
    groupName: string | null;
    memberSince: string;
    avatarId: string | null;
  };
  avatars: AvatarOption[];
  projects: OwnProjectItem[];
  projectLimit: number | null;
}

/** Hub de Configurações em rota única com abas inline (?aba=perfil|projetos|conta). */
export function ConfiguracoesClient({
  initialTab,
  profile,
  avatars,
  projects,
  projectLimit,
}: ConfiguracoesClientProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "/inicio/configuracoes";
  const [active, setActive] = useState<ConfigTabKey>(initialTab);
  const tabRefs = useRef<Record<ConfigTabKey, HTMLButtonElement | null>>({
    perfil: null,
    projetos: null,
    conta: null,
  });

  useEffect(() => {
    setActive(initialTab);
  }, [initialTab]);

  function selectTab(tab: ConfigTabKey, focus = false) {
    setActive(tab);
    const url = `${pathname}?aba=${tab}`;
    router.replace(url, { scroll: false });
    if (focus) tabRefs.current[tab]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    selectTab(TABS[nextIndex].key, true);
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Minha conta
        </p>
        <h1 className="page-title mt-2">Configurações</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">Perfil, projetos e conta</p>
      </header>

      <div className="ct-tabs ct-tab-line overflow-x-auto" role="tablist" aria-label="Seções das configurações">
        {TABS.map((tab, index) => {
          const selected = active === tab.key;
          return (
            <button
              key={tab.key}
              ref={(element) => {
                tabRefs.current[tab.key] = element;
              }}
              type="button"
              role="tab"
              id={`config-tab-${tab.key}`}
              aria-selected={selected}
              aria-controls={`config-panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              className="ct-tab"
              onClick={() => selectTab(tab.key)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <i className={`bi ${tab.icon}`} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id="config-panel-perfil"
        role="tabpanel"
        aria-labelledby="config-tab-perfil"
        hidden={active !== "perfil"}
        style={{ display: active === "perfil" ? undefined : "none" }}
        className="flex flex-col gap-5"
      >
        <AvatarCard avatars={avatars} currentAvatarId={profile.avatarId} />
        <ProfileDataCard
          fullName={profile.fullName}
          email={profile.email}
          profileType={profile.profileType}
          groupName={profile.groupName}
          memberSince={profile.memberSince}
        />
      </div>

      <div
        id="config-panel-projetos"
        role="tabpanel"
        aria-labelledby="config-tab-projetos"
        hidden={active !== "projetos"}
        style={{ display: active === "projetos" ? undefined : "none" }}
        className="flex flex-col gap-5"
      >
        <ProjectsManager projects={projects} limit={projectLimit} />
      </div>

      <div
        id="config-panel-conta"
        role="tabpanel"
        aria-labelledby="config-tab-conta"
        hidden={active !== "conta"}
        style={{ display: active === "conta" ? undefined : "none" }}
        className="flex flex-col gap-5"
      >
        <AccountCard email={profile.email} />
      </div>
    </div>
  );
}

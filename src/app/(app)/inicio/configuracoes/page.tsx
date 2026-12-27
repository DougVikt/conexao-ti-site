import type { Metadata } from "next";
import { ConfiguracoesClient, type ConfigTabKey } from "@/components/member/config/configuracoes-client";
import type { AvatarOption } from "@/components/member/config/avatar-card";
import type { OwnProjectItem } from "@/components/member/config/projects-manager";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getGroupName, getOwnProjects, getProfileAvatars, MAX_USER_PROJECTS } from "@/lib/data/member";
import { formatDateLongBR } from "@/lib/format";
import { projectCoverUrl } from "@/lib/github";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Configurações — Conexão TI",
};

function resolveTab(value: string | string[] | undefined): ConfigTabKey {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "projetos" || raw === "conta" || raw === "perfil") return raw;
  return "perfil";
}

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const profile = await requireActiveProfileOrRedirect("/inicio/configuracoes");
  const params = await searchParams;
  const initialTab = resolveTab(params.aba);

  const [avatarsData, ownProjects, groupName] = await Promise.all([
    getProfileAvatars(),
    getOwnProjects(profile.id),
    profile.profileType === "user" ? getGroupName(profile.groupId) : Promise.resolve(null),
  ]);

  // Garante o avatar padrão como primeira opção mesmo se a tabela vier vazia.
  const avatars: AvatarOption[] = avatarsData.map((avatar) => ({
    id: avatar.id,
    slug: avatar.slug,
    image_url: avatar.image_url,
    is_default: avatar.is_default,
  }));
  if (avatars.length === 0) {
    avatars.push({
      id: "fallback-generico",
      slug: "generico",
      image_url: "/avatares/generico.png",
      is_default: true,
    });
  }

  const projects: OwnProjectItem[] = ownProjects.map((project) => ({
    id: project.id,
    title: project.title,
    description: project.description,
    repo_url: project.repo_url,
    status: project.status,
    created_at: project.created_at,
    coverUrl: projectCoverUrl(project.repo_url),
  }));

  const isLimitedProfile = profile.profileType === "user";

  return (
    <ConfiguracoesClient
      initialTab={initialTab}
      profile={{
        fullName: profile.fullName,
        email: profile.email,
        profileType: profile.profileType,
        groupName,
        memberSince: formatDateLongBR(profile.createdAt),
        avatarId: profile.avatarId,
      }}
      avatars={avatars}
      projects={projects}
      projectLimit={isLimitedProfile ? MAX_USER_PROJECTS : null}
    />
  );
}

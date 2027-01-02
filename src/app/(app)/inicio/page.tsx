import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HomeAgendaCard } from "@/components/member/home-agenda-card";
import { MarkNoticeReadButton } from "@/components/member/mark-notice-read-button";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getUpcomingGlobalEvents, getActiveNotices, getOwnProjects, MAX_USER_PROJECTS } from "@/lib/data/member";
import { getPublicProjects } from "@/lib/data/public";
import { firstName, formatDateTimeBR, formatDateBR, toSaoPauloDateString } from "@/lib/format";
import { projectCoverUrl } from "@/lib/github";
import { projectStatusLabel, projectStatusPill } from "@/lib/project-utils";
import { sanitizeHtml } from "@/lib/sanitize";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Início — Conexão TI",
};

const QUICK_LINKS = [
  {
    href: "/inicio/biblioteca",
    icon: "bi-journal-bookmark",
    title: "Biblioteca",
    description: "Materiais, slides e resumos para baixar.",
  },
  {
    href: "/inicio/cursos",
    icon: "bi-mortarboard",
    title: "Cursos",
    description: "Graduação, grades curriculares e áreas de atuação.",
  },
  {
    href: "/inicio/cursos-complementares",
    icon: "bi-laptop",
    title: "Cursos complementares",
    description: "Cursos livres e recursos por área.",
  },
  {
    href: "/inicio/duvidas",
    icon: "bi-patch-question",
    title: "Dúvidas",
    description: "Consulte o FAQ ou envie sua pergunta.",
  },
  {
    href: "/inicio/forum",
    icon: "bi-chat-square-text",
    title: "Fórum",
    description: "Tópicos, respostas e discussões da comunidade.",
  },
] as const;

export default async function InicioPage() {
  const profile = await requireActiveProfileOrRedirect("/inicio");

  const [notices, globalEvents, projects, ownProjects] = await Promise.all([
    getActiveNotices(profile.id),
    getUpcomingGlobalEvents(30),
    getPublicProjects(),
    getOwnProjects(profile.id),
  ]);

  const latest = notices[0] ?? null;
  const latestHtml = latest ? sanitizeHtml(latest.content) : "";
  const totalNotices = notices.length;
  const communityProjects = projects.slice(0, 3).map((project) => ({
    ...project,
    coverUrl: projectCoverUrl(project.repo_url),
  }));
  const today = toSaoPauloDateString();
  const isLimitedProfile = profile.profileType === "user";

  return (
    <div className="flex flex-col gap-7">
      <header>
        <p className="section-eyebrow">
          <span className="section-eyebrow__num">{"//"}</span> Área do membro
        </p>
        <h1 className="page-title mt-2">Olá, {firstName(profile.fullName)}</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Seus avisos, agenda, projetos e atalhos da comunidade em um só lugar.
        </p>
      </header>

      {/* 1. Último aviso */}
      {latest ? (
        <section className="ct-card ct-card-pad relative overflow-hidden" aria-labelledby="ultimo-aviso-title">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{ background: "linear-gradient(90deg, transparent, var(--brand-primary), var(--brand-alt), transparent)" }}
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="section-eyebrow">
              <span className="section-eyebrow__num">01</span> Último aviso
            </span>
            {!latest.read ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-400/10 px-2.5 py-0.5 text-[0.68rem] font-semibold text-red-200">
                <span className="notice-dot" aria-hidden="true" />
                Novo
              </span>
            ) : null}
          </div>

          <h2 id="ultimo-aviso-title" className="mt-2.5 font-title text-xl font-bold leading-snug text-white">
            {latest.title}
          </h2>
          <p className="mt-1 font-code text-[0.7rem] text-[var(--text-subtle)]">
            {formatDateTimeBR(latest.created_at)}
          </p>
          <div
            className="rich-content clamp-3 mt-3"
            dangerouslySetInnerHTML={{ __html: latestHtml }}
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href={`/inicio/avisos#aviso-${latest.id}`} className="btn-cta-primary btn-sm">
              <i className="bi bi-book" aria-hidden="true" />
              Ler aviso
            </Link>
            {!latest.read ? <MarkNoticeReadButton noticeId={latest.id} /> : null}
            <Link
              href="/inicio/avisos"
              className="ml-auto text-[0.82rem] font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Ver todos os avisos ({totalNotices})
            </Link>
          </div>
        </section>
      ) : null}

      {/* 2. Agenda */}
      <HomeAgendaCard globalEvents={globalEvents} today={today} />

      {/* 3. Projetos da comunidade */}
      <section aria-labelledby="projetos-comunidade-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="projetos-comunidade-title" className="font-title text-lg font-bold text-white">
            Projetos da comunidade
          </h2>
          <Link
            href="/inicio/projetos-comunidade"
            className="text-[0.82rem] font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Ver todos os projetos
          </Link>
        </div>

        {communityProjects.length === 0 ? (
          <div className="ct-card ct-card-pad text-sm text-[var(--text-muted)]">
            Ainda não há projetos publicados.{" "}
            <Link href="/inicio/projetos-comunidade" className="font-semibold text-[var(--brand-primary)] hover:underline">
              Conheça a área de projetos
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {communityProjects.map((project) => (
              <article key={project.id} className="ct-card ct-card-hover flex flex-col overflow-hidden">
                <Image
                  src={project.coverUrl}
                  alt=""
                  width={1200}
                  height={600}
                  className="project-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={projectStatusPill(project.status)}>{projectStatusLabel(project.status)}</span>
                    <span className="pill pill-alt">
                      <i className="bi bi-patch-check" aria-hidden="true" />
                      GitHub verificado
                    </span>
                  </div>
                  <h3 className="font-title text-base font-bold leading-snug text-white">{project.title}</h3>
                  {project.description ? (
                    <p className="clamp-2 text-sm contributing text-[var(--text-muted)]">{project.description}</p>
                  ) : null}
                  <a
                    href={project.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto inline-flex items-center gap-1.5 pt-2 text-[0.82rem] font-semibold text-[var(--brand-primary)] hover:underline"
                  >
                    <i className="bi bi-github" aria-hidden="true" />
                    Ver no GitHub
                    <i className="bi bi-box-arrow-up-right text-[0.7rem]" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4. Acesso rápido */}
      <section aria-labelledby="acesso-rapido-title">
        <h2 id="acesso-rapido-title" className="mb-3 font-title text-lg font-bold text-white">
          Acesso rápido
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="ct-card ct-card-hover flex flex-col gap-1.5 p-4"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-lg text-[var(--brand-primary)]">
                <i className={`bi ${item.icon}`} aria-hidden="true" />
              </span>
              <span className="font-title text-[0.95rem] font-bold text-white">{item.title}</span>
              <span className="text-xs leading-snug text-[var(--text-muted)]">{item.description}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Meus projetos (rodapé, baixa importância) */}
      <section className="ct-card ct-card-pad" aria-labelledby="meus-projetos-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 id="meus-projetos-title" className="font-title text-base font-bold text-white">
              Meus projetos
            </h2>
            <span className="font-code text-[0.7rem] text-[var(--text-subtle)]">
              {isLimitedProfile ? `${ownProjects.length} de ${MAX_USER_PROJECTS}` : `${ownProjects.length} ativos`}
            </span>
          </div>
          <Link
            href="/inicio/configuracoes?aba=projetos"
            className="text-[0.78rem] font-semibold text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:underline"
          >
            Gerenciar em Configurações → Meus projetos
          </Link>
        </div>

        {ownProjects.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Você ainda não cadastrou projetos.{" "}
            <Link
              href="/inicio/configuracoes?aba=projetos"
              className="font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Adicionar projeto em Configurações → Meus projetos
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
            {ownProjects.map((project) => (
              <li key={project.id} className="flex flex-wrap items-center gap-2 py-2.5 first:pt-1 last:pb-0">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-main)]">
                  {project.title}
                </span>
                <span className="text-[0.7rem] text-[var(--text-subtle)]">{formatDateBR(project.created_at)}</span>
                <span className={projectStatusPill(project.status)}>{projectStatusLabel(project.status)}</span>
                <a
                  href={project.repo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--brand-primary)] hover:underline"
                >
                  <i className="bi bi-github" aria-hidden="true" />
                  GitHub
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

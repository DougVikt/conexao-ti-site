import type { Metadata } from "next";
import Link from "next/link";
import { OFFICIAL_LINKS } from "@/lib/site-content";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.sobre, path: "/sobre" });

const WHAT_YOU_FIND = [
  {
    icon: "bi-mortarboard",
    title: "Cursos de graduação",
    description: "Guia dos cursos de TI: objetivos, duração, grade, áreas de atuação e como escolher a sua formação.",
    href: "/cursos",
  },
  {
    icon: "bi-laptop",
    title: "Cursos livres e complementares",
    description: "Curadoria de cursos gratuitos e pagos para estudar programação, dados, cloud, segurança e mais.",
    href: "/cursos-complementares",
  },
  {
    icon: "bi-journal-bookmark",
    title: "Biblioteca de materiais",
    description: "Resumos, slides, provas e exercícios organizados por matéria, com download para membros ativos.",
    href: "/biblioteca",
  },
  {
    icon: "bi-diagram-3",
    title: "Projetos da comunidade",
    description: "Repositórios e projetos compartilhados por alunos e veteranos para inspirar e mostrar trabalho.",
    href: "/projetos",
  },
  {
    icon: "bi-patch-question",
    title: "Dúvidas e respostas",
    description: "Perguntas frequentes respondidas pela coordenação sobre acesso, estudos, eventos e carreira.",
    href: "/duvidas",
  },
  {
    icon: "bi-calendar-event",
    title: "Área de membros",
    description:
      "Com uma conta ativa: fórum, calendário, avisos, biblioteca, envio de perguntas e seus próprios projetos.",
    href: "/login",
  },
];

const VALUES = [
  {
    icon: "bi-people-fill",
    title: "Colaboração",
    description: "Ninguém aprende tecnologia sozinho. Compartilhar dúvidas, materiais e projetos fortalece todo mundo.",
  },
  {
    icon: "bi-unlock-fill",
    title: "Acesso democrático",
    description: "Reunimos opções gratuitas e pagas de estudo, com curadoria, para reduzir barreiras de entrada em TI.",
  },
  {
    icon: "bi-shield-check",
    title: "Respeito e segurança",
    description: "Um ambiente acolhedor, com regras claras de convivência, moderação e proteção de dados.",
  },
  {
    icon: "bi-journal-check",
    title: "Curadoria e transparência",
    description: "Conteúdo organizado por área e mantido pela comunidade, com espaço para correções e sugestões.",
  },
];

export default function SobrePage() {
  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Quem somos</span>
        </div>
        <h1 className="hero-title-gradient">Sobre a Conexão TI</h1>
        <p className="hero-subtitle mt-4">
          O ponto de encontro dos estudantes e profissionais de tecnologia. Uma comunidade feita de alunos para alunos,
          onde o conhecimento circula e cada pessoa ajuda a próxima a evoluir.
        </p>
      </header>

      <section className="ct-card ct-card-pad mx-auto max-w-4xl" aria-labelledby="missao-titulo">
        <div className="section-eyebrow mb-2">
          <span className="section-eyebrow__num">02</span>
          <span className="section-eyebrow__line" />
          <span>Nossa missão</span>
        </div>
        <h2 id="missao-titulo" className="font-title text-2xl font-bold text-white">
          Aprender junto, compartilhar sempre
        </h2>
        <div className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
          <p>
            A <strong className="text-white">Conexão TI</strong> é uma comunidade voltada para estudantes de Análise e
            Desenvolvimento de Sistemas, Sistemas de Informação, Redes de Computadores e áreas de tecnologia, além de
            profissionais que querem continuar aprendendo. Reunimos em um só lugar o que normalmente fica espalhado em
            vários grupos: orientação sobre cursos, materiais de estudo, projetos, dúvidas e avisos importantes.
          </p>
          <p>
            Acreditamos que informação de qualidade e networking não devem ser privilégio de poucos. Por isso
            organizamos cursos e recursos gratuitos e pagos, incentivamos projetos de alunos e mantemos canais ativos no
            Instagram, no Discord e no LinkedIn para que a comunidade continue conectada mesmo fora do site.
          </p>
        </div>
      </section>

      <section className="ct-section" aria-labelledby="encontra-titulo">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <div className="section-eyebrow mb-2 justify-center">
            <span className="section-eyebrow__num">03</span>
            <span className="section-eyebrow__line" />
            <span>O que você encontra aqui</span>
          </div>
          <h2 id="encontra-titulo" className="section-title">
            Tudo o que a comunidade oferece
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHAT_YOU_FIND.map((item) => (
            <Link key={item.href} href={item.href} className="ct-card ct-card-pad ct-card-hover block">
              <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
                <i className={`bi ${item.icon}`} aria-hidden="true" />
              </span>
              <h3 className="mb-1.5 font-title text-lg font-bold text-white">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="ct-section" aria-labelledby="valores-titulo">
        <div className="ct-card p-5 sm:p-8">
          <div className="mb-6 text-center">
            <div className="section-eyebrow mb-3 justify-center">
              <span className="section-eyebrow__num">04</span>
              <span className="section-eyebrow__line" />
              <span>Nossos compromissos</span>
            </div>
            <h2 id="valores-titulo" className="section-title">
              O que guia a comunidade
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value) => (
              <div key={value.title} className="perk-box">
                <i className={`bi ${value.icon} perk-icon`} aria-hidden="true" />
                <h3 className="mb-2 font-title text-[1.05rem] font-bold text-white">{value.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">{value.description}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm leading-relaxed text-[var(--text-muted)]">
            O tratamento de dados pessoais segue a{" "}
            <Link href="/privacidade" className="font-semibold text-[var(--brand-primary)] hover:underline">
              Política de Privacidade e LGPD
            </Link>
            , e a participação segue os{" "}
            <Link href="/termos" className="font-semibold text-[var(--brand-primary)] hover:underline">
              Termos de Uso
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="ct-section text-center" aria-labelledby="participe-titulo">
        <div
          className="relative overflow-hidden rounded-3xl border border-[var(--border-active)] p-7 sm:p-10"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(0,229,255,0.14) 0%, rgba(124,108,255,0.10) 38%, rgba(7,9,14,0.95) 72%)",
          }}
        >
          <div className="section-eyebrow mb-3 justify-center">
            <span className="section-eyebrow__num">05</span>
            <span className="section-eyebrow__line" />
            <span>Faça parte</span>
          </div>
          <h2 id="participe-titulo" className="section-title mb-3">
            Conheça quem faz acontecer
          </h2>
          <p className="mx-auto mb-6 max-w-xl text-sm text-[var(--text-muted)]">
            A Conexão TI é mantida por administradores voluntários e por membros que contribuem com materiais, projetos e
            discussões. Veja quem está à frente da comunidade ou fale com a equipe.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/adms" className="btn-cta-primary">
              <i className="bi bi-people" aria-hidden="true" /> Conhecer os ADMs
            </Link>
            <Link href="/contato" className="btn-cta-secondary">
              <i className="bi bi-envelope" aria-hidden="true" /> Falar com a equipe
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm">
            <a
              href={OFFICIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] transition-colors hover:text-[var(--brand-primary)]"
            >
              <i className="bi bi-instagram mr-1.5" aria-hidden="true" /> @conexaoti_
            </a>
            <a
              href={OFFICIAL_LINKS.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] transition-colors hover:text-[var(--brand-primary)]"
            >
              <i className="bi bi-discord mr-1.5" aria-hidden="true" /> Discord
            </a>
            <a
              href={OFFICIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] transition-colors hover:text-[var(--brand-primary)]"
            >
              <i className="bi bi-linkedin mr-1.5" aria-hidden="true" /> LinkedIn
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SupportCenter } from "@/components/public/support-center";
import { canAccessModule } from "@/lib/auth/permissions";
import { loadAdminPermissions } from "@/lib/auth/permissions-server";
import { getOptionalActiveProfile } from "@/lib/auth/session";
import { getOwnSupportMessages } from "@/lib/data/member";
import { getContactEmail } from "@/lib/env";
import { OFFICIAL_LINKS } from "@/lib/site-content";
import { PUBLIC_TITLES, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({ ...PUBLIC_TITLES.contato, path: "/contato" });

const QUICK_LINKS = [
  {
    href: "/duvidas",
    icon: "bi-patch-question",
    title: "Dúvidas frequentes",
    description: "Respostas sobre acesso, biblioteca, eventos, trilhas e projetos.",
  },
  {
    href: "/recuperar-senha",
    icon: "bi-key",
    title: "Recuperar senha",
    description: "Receba por e-mail um link para redefinir a senha da sua conta.",
  },
  {
    href: "/privacidade",
    icon: "bi-shield-lock",
    title: "Privacidade e LGPD",
    description: "Veja como tratamos seus dados e quais são os seus direitos.",
  },
  {
    href: "/termos",
    icon: "bi-file-earmark-text",
    title: "Termos de Uso",
    description: "Regras de participação, conteúdo, biblioteca e responsabilidades.",
  },
];

export default async function ContatoPage() {
  const contactEmail = getContactEmail();
  const profile = await getOptionalActiveProfile();

  // Administradores com o módulo de suporte enxergam a fila de solicitações
  // enviadas pelos membros; o formulário público é para membros comuns.
  if (profile) {
    const permissions =
      profile.profileType === "admin"
        ? await loadAdminPermissions(profile.id, profile.profileType)
        : null;
    const managesSupport =
      profile.profileType === "super_admin" ||
      (profile.profileType === "admin" &&
        permissions !== null &&
        canAccessModule(profile.profileType, permissions, "support"));
    if (managesSupport) redirect("/admin/suporte");
  }

  const ownMessages = profile ? await getOwnSupportMessages(profile.id) : [];

  return (
    <div className="ct-container pb-10">
      <header className="ct-page-header">
        <div className="section-eyebrow mb-3 justify-center">
          <span className="section-eyebrow__num">01</span>
          <span className="section-eyebrow__line" />
          <span>Estamos por aqui</span>
        </div>
        <h1 className="hero-title-gradient">Contato e Suporte</h1>
        <p className="hero-subtitle mt-4">
          Precisa de ajuda com a sua conta, encontrou um problema no site, quer sugerir um material ou fazer um pedido
          relacionado à LGPD? Use um destes canais oficiais.
        </p>
      </header>

      <SupportCenter
        profile={profile ? { fullName: profile.fullName, email: profile.email } : null}
        initialMessages={ownMessages}
        loginHref="/login?next=%2Fcontato%23suporte-membro"
      />

      <section aria-labelledby="canais-titulo" className="ct-section mx-auto max-w-4xl">
        <h2 id="canais-titulo" className="sr-only">
          Canais oficiais de contato
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="ct-card ct-card-pad">
            <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
              <i className="bi bi-envelope" aria-hidden="true" />
            </span>
            <h3 className="mb-1.5 font-title text-lg font-bold text-white">E-mail de suporte e privacidade</h3>
            <p className="mb-4 text-sm leading-relaxed text-[var(--text-muted)]">
              Suporte da conta, problemas de acesso, dúvidas sobre dados pessoais, denúncias de conteúdo e pedidos
              previstos na LGPD.
            </p>
            {contactEmail ? (
              <a href={`mailto:${contactEmail}`} className="btn-cta-primary btn-sm">
                <i className="bi bi-envelope-at" aria-hidden="true" /> {contactEmail}
              </a>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                O e-mail de suporte está em configuração. Enquanto isso, fale com a administração pelo{" "}
                <a
                  href={OFFICIAL_LINKS.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  Discord
                </a>
                .
              </p>
            )}
          </div>

          <div className="ct-card ct-card-pad">
            <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
              <i className="bi bi-discord" aria-hidden="true" />
            </span>
            <h3 className="mb-1.5 font-title text-lg font-bold text-white">Discord da comunidade</h3>
            <p className="mb-4 text-sm leading-relaxed text-[var(--text-muted)]">
              Suporte rápido, salas de voz e texto para tirar dúvidas, estudar em grupo e acompanhar eventos. Aberto
              24/7.
            </p>
            <a
              href={OFFICIAL_LINKS.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-secondary btn-sm"
            >
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Entrar no Discord
            </a>
          </div>

          <div className="ct-card ct-card-pad">
            <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
              <i className="bi bi-instagram" aria-hidden="true" />
            </span>
            <h3 className="mb-1.5 font-title text-lg font-bold text-white">Instagram</h3>
            <p className="mb-4 text-sm leading-relaxed text-[var(--text-muted)]">
              Avisos, novidades, divulgação de projetos e conteúdo sobre cursos e carreira em tecnologia.
            </p>
            <a
              href={OFFICIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-secondary btn-sm"
            >
              <i className="bi bi-instagram" aria-hidden="true" /> @conexaoti_
            </a>
          </div>

          <div className="ct-card ct-card-pad">
            <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
              <i className="bi bi-linkedin" aria-hidden="true" />
            </span>
            <h3 className="mb-1.5 font-title text-lg font-bold text-white">LinkedIn</h3>
            <p className="mb-4 text-sm leading-relaxed text-[var(--text-muted)]">
              Página oficial da comunidade para networking, oportunidades de estágio e divulgação de conquistas.
            </p>
            <a
              href={OFFICIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-secondary btn-sm"
            >
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Página Oficial
            </a>
          </div>
        </div>
      </section>

      <section className="ct-section mx-auto max-w-4xl" aria-labelledby="lgpd-titulo">
        <div className="ct-card ct-card-pad">
          <div className="section-eyebrow mb-2">
            <span className="section-eyebrow__num">03</span>
            <span className="section-eyebrow__line" />
            <span>Privacidade e LGPD</span>
          </div>
          <h2 id="lgpd-titulo" className="font-title text-xl font-bold text-white">
            Como exercer seus direitos sobre dados pessoais
          </h2>
          <div className="mt-3 flex flex-col gap-3 text-sm leading-relaxed text-[var(--text-muted)]">
            <p>
              Para pedidos de confirmação, acesso, correção, portabilidade, anonimização ou exclusão de dados, envie um
              e-mail {contactEmail ? "para o endereço acima" : "pelos canais oficiais"} com o assunto{" "}
              <strong className="text-white">“LGPD”</strong>, informando o e-mail cadastrado na sua conta. Você também
              pode consultar a{" "}
              <Link href="/privacidade" className="font-semibold text-[var(--brand-primary)] hover:underline">
                Política de Privacidade
              </Link>{" "}
              para entender quais dados são tratados e por quê.
            </p>
            <p>
              Responderemos em até 15 dias após o recebimento do pedido, podendo solicitar uma confirmação de identidade
              para proteger a sua conta.
            </p>
            <div className="ct-alert ct-alert-info flex items-start gap-2" role="note">
              <i className="bi bi-shield-exclamation mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                A Conexão TI nunca solicita senha, código de acesso ou pagamento por e-mail ou mensagem. Se alguém pedir
                esses dados em nome da comunidade, não envie e nos avise.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl" aria-labelledby="atalhos-titulo">
        <div className="section-eyebrow mb-4">
          <span className="section-eyebrow__num">04</span>
          <span className="section-eyebrow__line" />
          <span>Resolva mais rápido</span>
        </div>
        <h2 id="atalhos-titulo" className="sr-only">
          Atalhos úteis
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="ct-card ct-card-pad ct-card-hover flex items-start gap-3">
              <i className={`bi ${link.icon} mt-0.5 text-lg text-[var(--brand-primary)]`} aria-hidden="true" />
              <span>
                <span className="block font-title text-base font-bold text-white">{link.title}</span>
                <span className="mt-0.5 block text-sm text-[var(--text-muted)]">{link.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

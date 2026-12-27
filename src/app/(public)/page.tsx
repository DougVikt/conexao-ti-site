import type { Metadata } from "next";
import Link from "next/link";
import { HomePosts } from "@/components/public/home-posts";
import { getActiveChannels, getPublishedPosts } from "@/lib/data/public";
import { sanitizeHtml } from "@/lib/sanitize";
import { DEFAULT_DESCRIPTION, pageMetadata } from "@/lib/seo";
import {
  COMMUNITY_PERKS,
  HERO_CONTENT,
  SECTION_COPY,
  channelIconClass,
  isExternalUrl,
} from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Conexão TI – Comunidade Oficial de Tecnologia",
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

function constellationPoint(x: number, y: number, haloClass: string, nodeClass: string, haloRadius: number, nodeRadius: number) {
  return (
    <g key={`${x}-${y}`}>
      <circle className={`const-node-halo ${haloClass}`} cx={x} cy={y} r={haloRadius} />
      <circle className={`const-node ${nodeClass}`} cx={x} cy={y} r={nodeRadius} />
    </g>
  );
}

export default async function HomePage() {
  const [channels, posts] = await Promise.all([getActiveChannels(), getPublishedPosts(6)]);

  const postItems = posts.map((post) => ({
    id: post.id,
    title: post.title,
    excerpt: post.excerpt,
    contentHtml: sanitizeHtml(post.content),
    cover_image_url: post.cover_image_url,
    published_at: post.published_at,
  }));

  return (
    <>
      {/* Hero com prova social imediata */}
      <header className="ct-container hero-constellation-host py-14 text-center md:py-20">
        <svg
          className="hero-constellation"
          viewBox="0 0 1200 640"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          focusable="false"
        >
          <g strokeLinecap="round">
            <line x1="70" y1="140" x2="190" y2="60" />
            <line x1="70" y1="140" x2="240" y2="220" />
            <line x1="190" y1="60" x2="240" y2="220" />
            <line x1="240" y1="220" x2="330" y2="360" />
            <line x1="70" y1="140" x2="120" y2="300" />
            <line x1="120" y1="300" x2="60" y2="430" />
            <line x1="120" y1="300" x2="210" y2="470" className="is-alt" />
            <line x1="210" y1="470" x2="330" y2="360" />
            <line x1="60" y1="430" x2="210" y2="470" />

            <line x1="1130" y1="120" x2="1010" y2="60" />
            <line x1="1130" y1="120" x2="960" y2="200" />
            <line x1="1010" y1="60" x2="960" y2="200" className="is-alt" />
            <line x1="960" y1="200" x2="880" y2="400" />
            <line x1="1130" y1="120" x2="1080" y2="300" />
            <line x1="1080" y1="300" x2="1140" y2="420" />
            <line x1="1080" y1="300" x2="1010" y2="500" className="is-alt" />
            <line x1="1010" y1="500" x2="880" y2="400" />
            <line x1="1140" y1="420" x2="1010" y2="500" />
          </g>
          <g>
            <circle className="const-hub-ring" cx="70" cy="140" r="15" />
            {constellationPoint(70, 140, "", "", 8, 2.8)}
            {constellationPoint(190, 60, "", "is-twinkle", 7, 2.4)}
            {constellationPoint(240, 220, "", "", 7, 2.4)}
            {constellationPoint(120, 300, "", "is-twinkle", 8, 2.6)}
            {constellationPoint(60, 430, "is-alt", "is-alt", 6, 2.2)}
            {constellationPoint(210, 470, "", "", 7, 2.4)}
            {constellationPoint(330, 360, "", "is-twinkle", 7, 2.4)}

            <circle className="const-hub-ring is-alt" cx="1130" cy="120" r="15" />
            {constellationPoint(1130, 120, "is-alt", "is-alt", 8, 2.8)}
            {constellationPoint(1010, 60, "", "", 7, 2.4)}
            {constellationPoint(960, 200, "is-alt", "is-twinkle is-alt", 7, 2.4)}
            {constellationPoint(1080, 300, "", "", 8, 2.6)}
            {constellationPoint(1140, 420, "", "is-twinkle", 6, 2.2)}
            {constellationPoint(1010, 500, "", "is-twinkle", 7, 2.4)}
            {constellationPoint(880, 400, "", "", 7, 2.4)}
          </g>
        </svg>

        <div className="relative z-[1] mx-auto max-w-4xl">
          <div className="mb-3">
            <span className="badge-pill-tech">
              <i className="bi bi-patch-check-fill" aria-hidden="true" /> {HERO_CONTENT.badge}
            </span>
          </div>

          <h1 className="hero-main-title">
            {HERO_CONTENT.titleBefore}
            <span className="hero-highlight">{HERO_CONTENT.titleHighlight}</span>
            {HERO_CONTENT.titleAfter}
          </h1>

          <p className="hero-desc">
            {HERO_CONTENT.descriptionBefore}
            <strong>{HERO_CONTENT.instagramHandle}</strong>
            {HERO_CONTENT.descriptionAfter}
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={HERO_CONTENT.primaryCta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-primary"
            >
              <i className={`bi ${HERO_CONTENT.primaryCta.icon}`} aria-hidden="true" />
              {HERO_CONTENT.primaryCta.label}
            </a>
            <a
              href={HERO_CONTENT.discordCta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cta-secondary"
            >
              <i className={`bi ${HERO_CONTENT.discordCta.icon}`} aria-hidden="true" />
              {HERO_CONTENT.discordCta.label}
            </a>
            <a href={HERO_CONTENT.postsCta.href} className="btn-cta-secondary">
              <i className={`bi ${HERO_CONTENT.postsCta.icon}`} aria-hidden="true" />
              {HERO_CONTENT.postsCta.label}
            </a>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-6">
            {HERO_CONTENT.metrics.map((metric) => (
              <div key={metric.label}>
                <div className="font-title text-xl font-bold text-white sm:text-2xl">{metric.value}</div>
                <div className="text-xs text-[var(--text-muted)] sm:text-sm">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Canais sociais */}
      {channels.length > 0 ? (
        <section className="ct-container ct-section" id="redes" aria-labelledby="redes-titulo">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <div className="section-eyebrow mb-2">
              <span className="section-eyebrow__num">{SECTION_COPY.redes.num}</span>
              <span className="section-eyebrow__line" />
              <span>{SECTION_COPY.redes.eyebrow}</span>
            </div>
            <h2 id="redes-titulo" className="section-title">
              {SECTION_COPY.redes.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{SECTION_COPY.redes.description}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((channel, index) => {
              const external = isExternalUrl(channel.url);
              const cardContent = (
                <>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className={`social-icon-box ${channelIconClass(channel.icon, channel.url)}`}>
                      <i className={`bi ${channel.icon || "bi-link-45deg"}`} aria-hidden="true" />
                    </div>
                    <span className="social-card-index">
                      <span className="social-card-index__dot" aria-hidden="true" />
                      Canal {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="social-card-title">{channel.name}</h3>
                  {channel.handle ? <div className="social-card-handle">{channel.handle}</div> : null}
                  {channel.badge ? <div className="social-card-tagline">{channel.badge}</div> : null}
                  {channel.description ? <p className="social-card-desc">{channel.description}</p> : null}
                  <div className="social-card-action">
                    <span className="cta-text">{channel.cta || (external ? "Acessar canal" : "Abrir")}</span>
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </div>
                </>
              );
              return external ? (
                <a
                  key={channel.id}
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-hub-card"
                >
                  {cardContent}
                </a>
              ) : (
                <Link key={channel.id} href={channel.url} className="social-hub-card">
                  {cardContent}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Publicações */}
      {postItems.length > 0 ? (
        <section className="ct-container ct-section" id="posts" aria-labelledby="posts-titulo">
          <div className="mb-6">
            <div className="section-eyebrow mb-2">
              <span className="section-eyebrow__num">{SECTION_COPY.posts.num}</span>
              <span className="section-eyebrow__line" />
              <span>{SECTION_COPY.posts.eyebrow}</span>
            </div>
            <h2 id="posts-titulo" className="section-title">
              {SECTION_COPY.posts.title}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">{SECTION_COPY.posts.description}</p>
          </div>
          <HomePosts posts={postItems} />
        </section>
      ) : null}

      {/* Benefícios */}
      <section className="ct-container ct-section" aria-labelledby="beneficios-titulo">
        <div className="ct-card p-5 sm:p-8 md:p-10">
          <div className="mb-6 text-center">
            <div className="section-eyebrow mb-3 justify-center">
              <span className="section-eyebrow__num">{SECTION_COPY.perks.num}</span>
              <span className="section-eyebrow__line" />
              <span>{SECTION_COPY.perks.eyebrow}</span>
            </div>
            <h2 id="beneficios-titulo" className="section-title">
              {SECTION_COPY.perks.title}
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {COMMUNITY_PERKS.map((perk) => (
              <div key={perk.title} className="perk-box">
                <i className={`bi ${perk.icon} perk-icon`} aria-hidden="true" />
                <h3 className="mb-2 font-title text-[1.05rem] font-bold text-white">{perk.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">{perk.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="ct-container ct-section text-center" aria-labelledby="cta-final-titulo">
        <div
          className="relative overflow-hidden rounded-3xl border border-[var(--border-active)] p-7 sm:p-10 md:p-12"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(0,229,255,0.14) 0%, rgba(124,108,255,0.10) 38%, rgba(7,9,14,0.95) 72%)",
          }}
        >
          <div className="section-eyebrow mb-3 justify-center">
            <span className="section-eyebrow__num">{SECTION_COPY.cta.num}</span>
            <span className="section-eyebrow__line" />
            <span>{SECTION_COPY.cta.eyebrow}</span>
          </div>
          <h2 id="cta-final-titulo" className="section-title mb-3">
            {SECTION_COPY.cta.title}
          </h2>
          <p className="mx-auto mb-6 max-w-xl text-sm text-[var(--text-muted)]">{SECTION_COPY.cta.description}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {SECTION_COPY.cta.buttons.map((button) => (
              <a
                key={button.label}
                href={button.href}
                target="_blank"
                rel="noopener noreferrer"
                className={button.primary ? "btn-cta-primary" : "btn-cta-secondary"}
              >
                <i className={`bi ${button.icon}`} aria-hidden="true" />
                {button.label}
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

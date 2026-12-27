import Image from "next/image";
import type { TeamMemberData } from "@/lib/data/public";
import { initialsFromName } from "@/lib/format";

/** Grade de ADMs: foto real (ou iniciais estilizadas) + bio + tags + redes. */
export function TeamGrid({ members }: { members: TeamMemberData[] }) {
  if (members.length === 0) {
    return (
      <div className="ct-card ct-card-pad text-center">
        <i className="bi bi-people text-3xl text-[var(--text-subtle)]" aria-hidden="true" />
        <p className="mt-3 text-sm text-[var(--text-muted)]">Nenhum membro da equipe cadastrado ainda.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => {
        const socials = [
          { href: member.github_url, icon: "bi-github", label: `GitHub de ${member.name}` },
          { href: member.linkedin_url, icon: "bi-linkedin", label: `LinkedIn de ${member.name}` },
          { href: member.instagram_url, icon: "bi-instagram", label: `Instagram de ${member.name}` },
        ].filter((social) => Boolean(social.href));

        return (
          <article key={member.id} className="ct-card ct-card-hover flex flex-col gap-3 p-4">
            {member.photo_url ? (
              <Image
                src={member.photo_url}
                alt={`Foto de ${member.name}`}
                width={480}
                height={480}
                className="adm-photo"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
              />
            ) : (
              <div className="adm-initials" role="img" aria-label={`Iniciais de ${member.name}`}>
                {member.initials?.trim() || initialsFromName(member.name)}
              </div>
            )}

            <div>
              <h2 className="font-title text-base font-bold leading-snug text-white">{member.name}</h2>
              <p className="mt-0.5 font-code text-[0.7rem] uppercase tracking-wider text-[var(--brand-primary)]">
                {member.role_title}
              </p>
            </div>

            {member.bio ? <p className="text-sm leading-relaxed text-[var(--text-muted)]">{member.bio}</p> : null}

            {member.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {member.tags.map((tag) => (
                  <span key={tag} className="pill pill-alt">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            {socials.length > 0 ? (
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                {socials.map((social) => (
                  <a
                    key={social.icon}
                    href={social.href ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-icon"
                    aria-label={social.label}
                    title={social.label}
                  >
                    <i className={`bi ${social.icon}`} aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

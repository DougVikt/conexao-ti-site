import Link from "next/link";
import { FOOTER_CONTENT, FOOTER_LINKS } from "@/lib/site-content";

/** Rodapé público (home e páginas institucionais). */
export function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="ct-container">
        <p className="site-footer__message">{FOOTER_CONTENT.message}</p>
        <nav className="site-footer__links" aria-label="Institucional e legal">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="site-footer__meta">{FOOTER_CONTENT.meta}</p>
        <Link href="/login" className="site-footer__login">
          <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
          Entrar
        </Link>
      </div>
    </footer>
  );
}

import sanitize from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "code",
  "pre",
  "hr",
  "span",
];

let hooksInstalled = false;

function installHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;
  sanitize.addHook("afterSanitizeAttributes", (node: Element) => {
    if (node.tagName === "A") {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    }
  });
}

/**
 * Sanitiza HTML no servidor para posts, avisos e respostas.
 * Remove scripts/estilos/eventos, restringe tags e força links externos
 * seguros. Sempre usar antes de salvar e ao renderizar conteúdo do banco.
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return "";
  installHooks();
  return sanitize.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "title", "target", "rel"],
  }).trim();
}

/** Converte HTML sanitizado em texto simples (para resumos e descrições). */
export function htmlToPlainText(html: string | null | undefined): string {
  if (!html) return "";
  return sanitize
    .sanitize(html, { ALLOWED_TAGS: [] })
    .replace(/\s+/g, " ")
    .trim();
}

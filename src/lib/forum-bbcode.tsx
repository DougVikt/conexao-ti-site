import { isValidElement, type ReactNode } from "react";

/**
 * Renderizador BBCode seguro do fórum.
 *
 * O texto é convertido diretamente em nós React — HTML digitado pelo usuário
 * aparece como texto e nunca é executado (sem dangerouslySetInnerHTML).
 * Tags suportadas: b, i, u, list, quote, url e code. `[img]` não é suportado
 * e aparece como texto. Links aceitam apenas http(s).
 */

export const FORUM_CODE_LANGS = ["javascript", "python", "java", "html", "css", "sql"] as const;

/** Tags permitidas nas assinaturas (mesma regra do legado). */
export const FORUM_SIGNATURE_TAGS = ["b", "i", "u", "url"] as const;

const MAX_DEPTH = 12;
const SAFE_URL_RE = /^https?:\/\/[^\s"'<>]+$/i;
const TOKEN_RE =
  /\[code(?:=([a-zA-Z0-9_+-]+))?\]([\s\S]*?)\[\/code\]|\[(\/?)(b|i|u|list|quote|url)(?:=([^\]\n]*))?\]|\[\*\]/gi;

interface Frame {
  tag: string;
  children: ReactNode[];
  wrap: (children: ReactNode[], key: string) => ReactNode;
  bare?: boolean;
}

function safeUrl(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return SAFE_URL_RE.test(trimmed) ? trimmed : null;
}

function extractText(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map((child) => extractText(child)).join("");
  if (isValidElement<{ children?: ReactNode }>(children)) {
    return extractText(children.props.children);
  }
  return "";
}

function mergeChild(children: ReactNode[], node: ReactNode): void {
  if (typeof node === "string") {
    const lastIndex = children.length - 1;
    if (lastIndex >= 0 && typeof children[lastIndex] === "string") {
      children[lastIndex] = (children[lastIndex] as string) + node;
      return;
    }
  }
  children.push(node);
}

function createListFrame(): Frame {
  return {
    tag: "list",
    children: [],
    wrap: (children, key) => <ul key={key}>{children}</ul>,
  };
}

function createItemFrame(): Frame {
  return {
    tag: "li",
    children: [],
    wrap: (children, key) => <li key={key}>{children}</li>,
  };
}

/**
 * Converte o BBCode em uma lista de nós React. `allowed` limita as tags
 * (usado nas assinaturas); tags não permitidas aparecem como texto puro.
 */
export function renderForumBbcodeNodes(source: string, allowed?: readonly string[]): ReactNode[] {
  const text = String(source ?? "");
  const can = (tag: string) => !allowed || allowed.includes(tag);
  let seq = 0;
  const nextKey = () => `bb-${seq++}`;

  const root: Frame = { tag: "", children: [], wrap: (children) => children };
  const stack: Frame[] = [root];
  const top = () => stack[stack.length - 1];

  const pushToTop = (node: ReactNode) => mergeChild(top().children, node);

  const popFrame = () => {
    if (stack.length <= 1) return;
    const frame = stack.pop() as Frame;
    const key = nextKey();
    if (frame.tag === "url" && frame.bare) {
      const address = extractText(frame.children).trim();
      const href = safeUrl(address);
      const node = href ? (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
          {frame.children.length > 0 ? frame.children : address}
        </a>
      ) : (
        <span key={key}>{frame.children}</span>
      );
      pushToTop(node);
      return;
    }
    pushToTop(frame.wrap(frame.children, key));
  };

  let last = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(text))) {
    if (match.index > last) pushToTop(text.slice(last, match.index));
    last = TOKEN_RE.lastIndex;

    const [raw, codeLang, codeContent, closing, name, arg] = match;
    const tag = (name ?? "").toLowerCase();

    if (codeContent !== undefined) {
      if (can("code")) {
        const lang = (codeLang ?? "").toLowerCase();
        const langClass = (FORUM_CODE_LANGS as readonly string[]).includes(lang) ? `language-${lang}` : undefined;
        pushToTop(
          <pre key={nextKey()}>
            <code className={langClass}>{codeContent.replace(/^\n/, "")}</code>
          </pre>,
        );
      } else {
        pushToTop(raw);
      }
      continue;
    }

    if (raw === "[*]") {
      const current = top();
      if (current.tag === "li") {
        popFrame();
        stack.push(createItemFrame());
      } else if (current.tag === "list") {
        stack.push(createItemFrame());
      } else {
        pushToTop(raw);
      }
      continue;
    }

    if (tag && !closing) {
      if (!can(tag) || stack.length >= MAX_DEPTH) {
        pushToTop(raw);
        continue;
      }
      let frame: Frame;
      if (tag === "quote") {
        const author = (arg ?? "").trim();
        frame = {
          tag: "quote",
          children: [],
          wrap: (children, key) => (
            <blockquote key={key}>
              {author ? <cite>{author} escreveu:</cite> : null}
              {children}
            </blockquote>
          ),
        };
      } else if (tag === "url") {
        const href = safeUrl(arg);
        frame = {
          tag: "url",
          children: [],
          bare: !arg,
          wrap: (children, key) =>
            href ? (
              <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
                {children}
              </a>
            ) : (
              <span key={key}>{children}</span>
            ),
        };
      } else if (tag === "list") {
        frame = createListFrame();
      } else if (tag === "b") {
        frame = { tag, children: [], wrap: (children, key) => <strong key={key}>{children}</strong> };
      } else if (tag === "i") {
        frame = { tag, children: [], wrap: (children, key) => <em key={key}>{children}</em> };
      } else {
        frame = { tag, children: [], wrap: (children, key) => <u key={key}>{children}</u> };
      }
      stack.push(frame);
      continue;
    }

    if (tag && closing) {
      let index = -1;
      for (let i = stack.length - 1; i >= 1; i -= 1) {
        if (stack[i].tag === tag) {
          index = i;
          break;
        }
      }
      if (index === -1) {
        pushToTop(raw);
      } else {
        while (stack.length - 1 >= index) popFrame();
      }
      continue;
    }

    pushToTop(raw);
  }

  if (last < text.length) pushToTop(text.slice(last));
  while (stack.length > 1) popFrame();

  return root.children;
}

/** Componente de exibição de uma mensagem/assinatura em BBCode. */
export function ForumBbcode({
  source,
  allowed,
  className,
}: {
  source: string;
  allowed?: readonly string[];
  className?: string;
}) {
  return (
    <div className={className ? `forum-body ${className}` : "forum-body"}>
      {renderForumBbcodeNodes(source, allowed)}
    </div>
  );
}

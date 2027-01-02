"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { FORUM_CODE_LANGS, ForumBbcode } from "@/lib/forum-bbcode";

interface BbcodeEditorProps {
  /** Nome do campo no FormData (a textarea participa do formulário). */
  name?: string;
  id?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  minHeight?: number;
  maxLength?: number;
  placeholder?: string;
  required?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}

/**
 * Editor BBCode do fórum: textarea + barra (B, I, U, Citar, Lista, Link,
 * Código com linguagem e Pré-visualizar). Sem imagem e sem HTML: a
 * pré-visualização usa o mesmo renderizador seguro do site.
 */
export function BbcodeEditor({
  name = "body",
  id,
  value,
  onChange,
  rows = 10,
  minHeight,
  maxLength,
  placeholder,
  required,
  ariaInvalid,
  ariaDescribedBy,
}: BbcodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [preview, setPreview] = useState(false);
  const [codeLang, setCodeLang] = useState<string>("javascript");

  function focusSelection(start: number, end: number) {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  }

  function wrap(open: string, close: string, placeholderText: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const inner = selected || placeholderText;
    const next = value.slice(0, start) + open + inner + close + value.slice(end);
    onChange(next);
    const innerStart = start + open.length;
    focusSelection(innerStart, innerStart + inner.length);
  }

  function handleList() {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end).trim();
    const items = selected
      ? selected
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `[*]${line.replace(/^\[\*\]\s*/, "")}`)
          .join("\n")
      : "[*]item 1\n[*]item 2";
    const block = `[list]\n${items}\n[/list]`;
    const next = value.slice(0, start) + block + value.slice(end);
    onChange(next);
    focusSelection(start + block.length, start + block.length);
  }

  function handleLink() {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end).trim();
    if (/^https?:\/\/\S+$/i.test(selected)) {
      const block = `[url=${selected}]${selected}[/url]`;
      onChange(value.slice(0, start) + block + value.slice(end));
      focusSelection(start + block.length, start + block.length);
      return;
    }
    const label = selected || "texto do link";
    const url = selected ? "https://" : "https://exemplo.com";
    const block = `[url=${url}]${label}[/url]`;
    onChange(value.slice(0, start) + block + value.slice(end));
    const urlStart = start + "[url=".length;
    focusSelection(urlStart, urlStart + url.length);
  }

  function handleCode() {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const lang = (FORUM_CODE_LANGS as readonly string[]).includes(codeLang) ? codeLang : "";
    const open = lang ? `[code=${lang}]\n` : "[code]\n";
    const close = "\n[/code]";
    const inner = selected || "// seu código aqui";
    const next = value.slice(0, start) + open + inner + close + value.slice(end);
    onChange(next);
    const innerStart = start + open.length;
    focusSelection(innerStart, innerStart + inner.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      wrap("[b]", "[/b]", "texto");
    } else if (key === "i") {
      event.preventDefault();
      wrap("[i]", "[/i]", "texto");
    } else if (key === "u") {
      event.preventDefault();
      wrap("[u]", "[/u]", "texto");
    }
  }

  const counter = maxLength ? `${value.length.toLocaleString("pt-BR")} / ${maxLength.toLocaleString("pt-BR")}` : null;

  return (
    <div className="forum-editor">
      <div className="forum-editor__toolbar" role="toolbar" aria-label="Formatação da mensagem">
        <button type="button" className="forum-tool" onClick={() => wrap("[b]", "[/b]", "texto")} title="Negrito (Ctrl+B)">
          <strong>B</strong>
          <span className="sr-only">Negrito</span>
        </button>
        <button type="button" className="forum-tool" onClick={() => wrap("[i]", "[/i]", "texto")} title="Itálico (Ctrl+I)">
          <em>I</em>
          <span className="sr-only">Itálico</span>
        </button>
        <button type="button" className="forum-tool" onClick={() => wrap("[u]", "[/u]", "texto")} title="Sublinhado (Ctrl+U)">
          <span className="underline">U</span>
          <span className="sr-only">Sublinhado</span>
        </button>
        <button
          type="button"
          className="forum-tool"
          onClick={() => wrap("[quote]", "[/quote]", "Texto citado")}
          title="Citar um trecho"
        >
          <i className="bi bi-quote" aria-hidden="true" /> Citar
        </button>
        <button type="button" className="forum-tool" onClick={handleList} title="Lista com marcadores">
          <i className="bi bi-list-ul" aria-hidden="true" /> Lista
        </button>
        <button type="button" className="forum-tool" onClick={handleLink} title="Inserir link http(s)">
          <i className="bi bi-link-45deg" aria-hidden="true" /> Link
        </button>
        <select
          aria-label="Linguagem do bloco de código"
          value={codeLang}
          onChange={(event) => setCodeLang(event.target.value)}
        >
          {FORUM_CODE_LANGS.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        <button type="button" className="forum-tool" onClick={handleCode} title="Inserir bloco de código">
          <i className="bi bi-code-slash" aria-hidden="true" /> Código
        </button>
        <button
          type="button"
          className={preview ? "forum-tool forum-tool--active" : "forum-tool"}
          onClick={() => setPreview((current) => !current)}
          aria-pressed={preview}
          title="Pré-visualizar a mensagem"
        >
          <i className="bi bi-eye" aria-hidden="true" /> Pré-visualizar
        </button>
        {counter ? (
          <span className="ml-auto font-code text-[0.68rem] text-[var(--text-subtle)]" aria-hidden="true">
            {counter}
          </span>
        ) : null}
      </div>

      <textarea
        ref={textareaRef}
        id={id}
        name={name}
        rows={rows}
        required={required}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="ct-textarea forum-editor__textarea"
        style={minHeight ? { minHeight } : undefined}
        aria-invalid={ariaInvalid ? "true" : undefined}
        aria-describedby={ariaDescribedBy}
      />

      {preview ? (
        <div className="forum-editor__preview" aria-live="polite">
          <p className="forum-editor__preview-label">Pré-visualização</p>
          <ForumBbcode source={value.trim() ? value : "Nada para pré-visualizar ainda."} />
        </div>
      ) : null}
    </div>
  );
}

/** Botões de formatação reutilizáveis (atalhos do editor completo). */
export const FORUM_EDITOR_HELP =
  "Use B, I, U, Citar, Lista, Link e Código. HTML não é executado e imagens não são suportadas.";

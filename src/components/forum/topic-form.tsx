"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { createForumTopicAction } from "@/app/(app)/inicio/forum/actions";
import { PendingSpinner } from "@/components/admin/admin-ui";
import { BbcodeEditor } from "@/components/forum/bbcode-editor";
import {
  FORUM_BASE,
  FORUM_BODY_MAX,
  FORUM_MAX_TAGS,
  FORUM_TITLE_MAX,
  FORUM_TITLE_MIN,
  FORUM_TOPIC_TYPES,
  FORUM_TOPIC_TYPE_LABELS,
  forumCategoryHref,
  forumTopicHref,
} from "@/lib/forum";

export interface TopicFormForumOption {
  id: string;
  slug: string;
  name: string;
  description: string;
  rules: string;
}

export interface TopicFormAreaGroup {
  area: { id: string; name: string };
  forums: TopicFormForumOption[];
}

interface TopicFormProps {
  groups: TopicFormAreaGroup[];
  initialCategoryId?: string | null;
  blocked?: boolean;
  blockedReason?: string | null;
}

/** Formulário de criação de tópico (primeira mensagem + metadados). */
export function TopicForm({ groups, initialCategoryId, blocked = false, blockedReason = null }: TopicFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(createForumTopicAction, null);

  const allForums = groups.flatMap((group) => group.forums);
  const validInitial = initialCategoryId && allForums.some((forum) => forum.id === initialCategoryId)
    ? initialCategoryId
    : "";

  const [categoryId, setCategoryId] = useState(validInitial);
  const [type, setType] = useState<string>("discussao");
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [body, setBody] = useState("");
  const initialForum = validInitial ? allForums.find((forum) => forum.id === validInitial) ?? null : null;

  useEffect(() => {
    if (state?.ok && state.data?.topicId) {
      const topicId = state.data.topicId;
      router.push(forumTopicHref(topicId));
      router.refresh();
    }
  }, [state, router]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const generalError = state && !state.ok && Object.keys(fieldErrors).length === 0 ? state.message : null;
  const selectedForum = allForums.find((forum) => forum.id === categoryId) ?? null;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div aria-live="polite" className="flex flex-col gap-2">
        {state?.ok ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{state.message ?? "Tópico publicado."}</span>
          </div>
        ) : null}
        {generalError ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{generalError}</span>
          </div>
        ) : null}
        {blocked ? (
          <div className="ct-alert ct-alert-warn flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-triangle mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              {blockedReason ??
                "As publicações do fórum estão temporariamente pausadas porque o banco atingiu o limite de armazenamento."}
            </span>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="forum-topic-category" className="ct-label">
            Fórum
          </label>
          <select
            id="forum-topic-category"
            name="category_id"
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="ct-select"
            aria-invalid={fieldErrors.category_id ? "true" : undefined}
            aria-describedby={fieldErrors.category_id ? "forum-topic-category-error" : undefined}
          >
            <option value="" disabled>
              Selecione o subfórum…
            </option>
            {groups.map((group) => (
              <optgroup key={group.area.id} label={group.area.name}>
                {group.forums.map((forum) => (
                  <option key={forum.id} value={forum.id}>
                    {forum.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {fieldErrors.category_id ? (
            <p id="forum-topic-category-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
              {fieldErrors.category_id}
            </p>
          ) : (
            <p className="ct-help">Escolha o subfórum mais adequado ao assunto.</p>
          )}
        </div>

        <div>
          <label htmlFor="forum-topic-type" className="ct-label">
            Tipo de tópico
          </label>
          <select
            id="forum-topic-type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="ct-select"
            aria-invalid={fieldErrors.type ? "true" : undefined}
          >
            {FORUM_TOPIC_TYPES.map((value) => (
              <option key={value} value={value}>
                {FORUM_TOPIC_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
          {fieldErrors.type ? (
            <p className="mt-1 text-[0.8rem] text-red-300" role="alert">
              {fieldErrors.type}
            </p>
          ) : (
            <p className="ct-help">Ajuda a filtrar e encontrar o tópico depois.</p>
          )}
        </div>
      </div>

      {selectedForum ? (
        <div className="forum-rules">
          <strong>{selectedForum.name}</strong>
          {selectedForum.description ? ` — ${selectedForum.description}` : ""}
          {selectedForum.rules ? (
            <>
              {"\n"}
              {selectedForum.rules}
            </>
          ) : null}
        </div>
      ) : null}

      <div>
        <label htmlFor="forum-topic-title" className="ct-label">
          Título
        </label>
        <input
          id="forum-topic-title"
          name="title"
          type="text"
          required
          minLength={FORUM_TITLE_MIN}
          maxLength={FORUM_TITLE_MAX}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="ct-input"
          placeholder="Ex.: Como organizar meus estudos de SQL para a prova?"
          aria-invalid={fieldErrors.title ? "true" : undefined}
          aria-describedby={fieldErrors.title ? "forum-topic-title-error" : "forum-topic-title-help"}
        />
        {fieldErrors.title ? (
          <p id="forum-topic-title-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.title}
          </p>
        ) : (
          <p id="forum-topic-title-help" className="ct-help">
            De {FORUM_TITLE_MIN} a {FORUM_TITLE_MAX} caracteres. Seja objetivo.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="forum-topic-tags" className="ct-label">
          Tags (opcional)
        </label>
        <input
          id="forum-topic-tags"
          name="tags"
          type="text"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          className="ct-input"
          placeholder="Ex.: sql, banco-de-dados, prova"
          aria-invalid={fieldErrors.tags ? "true" : undefined}
          aria-describedby={fieldErrors.tags ? "forum-topic-tags-error" : "forum-topic-tags-help"}
          autoComplete="off"
        />
        {fieldErrors.tags ? (
          <p id="forum-topic-tags-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.tags}
          </p>
        ) : (
          <p id="forum-topic-tags-help" className="ct-help">
            Até {FORUM_MAX_TAGS} tags separadas por vírgula (máximo de 30 caracteres cada).
          </p>
        )}
      </div>

      <div>
        <label htmlFor="forum-topic-body" className="ct-label">
          Mensagem
        </label>
        <BbcodeEditor
          id="forum-topic-body"
          name="body"
          value={body}
          onChange={setBody}
          rows={12}
          minHeight={220}
          maxLength={FORUM_BODY_MAX}
          required
          placeholder="Descreva o assunto com detalhes. Use a barra acima para formatar o texto."
          ariaInvalid={Boolean(fieldErrors.body)}
          ariaDescribedBy={fieldErrors.body ? "forum-topic-body-error" : "forum-topic-body-help"}
        />
        {fieldErrors.body ? (
          <p id="forum-topic-body-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
            {fieldErrors.body}
          </p>
        ) : (
          <p id="forum-topic-body-help" className="ct-help">
            De 2 a 20.000 caracteres. HTML não é executado e imagens não são suportadas.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="btn-cta-primary btn-sm"
          disabled={isPending || blocked || groups.length === 0}
          aria-busy={isPending}
        >
          {isPending ? <PendingSpinner /> : <i className="bi bi-send" aria-hidden="true" />}
          {isPending ? "Publicando…" : "Publicar tópico"}
        </button>
        <Link href={initialForum ? forumCategoryHref(initialForum.slug) : FORUM_BASE} className="btn-ghost btn-sm">
          Cancelar
        </Link>
        <span className="text-xs text-[var(--text-subtle)]">
          Aguarde 30 segundos entre a criação de tópicos. Limite de 20 tópicos por dia.
        </span>
      </div>
    </form>
  );
}

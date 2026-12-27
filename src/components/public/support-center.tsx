"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { submitSupportMessageAction } from "@/app/(public)/contato/actions";
import { formatDateTimeBR } from "@/lib/format";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_CATEGORY_DESCRIPTIONS,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_STATUS_LABELS,
  supportCategoryIcon,
  supportCategoryLabel,
  supportStatusPillClass,
  type MemberSupportMessage,
} from "@/lib/support";
import type { SupportCategory } from "@/types/database";

interface SupportCenterProps {
  profile: { fullName: string; email: string } | null;
  initialMessages: MemberSupportMessage[];
  loginHref: string;
}

/**
 * Canal de suporte e feedback na página /contato.
 * Visitantes anônimos veem o convite para entrar; membros ativos têm o
 * formulário e o histórico das próprias solicitações com as respostas.
 */
export function SupportCenter({ profile, initialMessages, loginHref }: SupportCenterProps) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [category, setCategory] = useState<SupportCategory>("suporte");
  const [message, setMessage] = useState("");
  const [state, formAction, isPending] = useActionState(submitSupportMessageAction, null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (state?.ok) {
      setMessage("");
      setCategory("suporte");
      router.refresh();
    }
  }, [state, router]);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const firstName = profile ? profile.fullName.trim().split(/\s+/)[0] || profile.fullName : "";

  return (
    <section id="suporte-membro" className="ct-section mx-auto max-w-4xl" aria-labelledby="suporte-membro-titulo">
      <div className="mb-4">
        <div className="section-eyebrow mb-2">
          <span className="section-eyebrow__num">02</span>
          <span className="section-eyebrow__line" />
          <span>Suporte e feedback</span>
        </div>
        <h2 id="suporte-membro-titulo" className="font-title text-2xl font-bold text-white">
          Fale com a administração
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
          Membros com conta ativa podem enviar solicitações de suporte, feedbacks e sugestões direto para a equipe e
          acompanhar as respostas por aqui.
        </p>
      </div>

      {!profile ? (
        <div className="ct-card ct-card-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xl text-[var(--brand-primary)]">
              <i className="bi bi-life-preserver" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-title text-lg font-bold text-white">Entre para enviar suporte ou feedback</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                O formulário é exclusivo para membros logados, para que a equipe saiba quem está falando e você possa
                acompanhar as respostas. Ainda não tem conta? Use um código de acesso para se cadastrar.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href={loginHref} className="btn-cta-primary btn-sm">
              <i className="bi bi-box-arrow-in-right" aria-hidden="true" /> Entrar para enviar
            </Link>
            <Link href="/login?modo=cadastro" className="btn-cta-secondary btn-sm">
              <i className="bi bi-person-plus" aria-hidden="true" /> Criar conta
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="ct-card ct-card-pad">
            <h3 className="font-title text-lg font-bold text-white">Nova mensagem</h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Olá, {firstName}! Descreva sua dúvida, problema ou sugestão. A resposta da administração aparece em “Suas
              solicitações”.
            </p>

            <form action={formAction} className="mt-4 flex flex-col gap-4" noValidate>
              <div aria-live="polite" className="flex flex-col gap-2">
                {state?.ok ? (
                  <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
                    <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{state.message}</span>
                  </div>
                ) : null}
                {state && !state.ok && state.code !== "validation_error" ? (
                  <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                    <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{state.message}</span>
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="support-category" className="ct-label">
                  Tipo de mensagem
                </label>
                <select
                  id="support-category"
                  name="category"
                  required
                  value={category}
                  onChange={(event) => setCategory(event.target.value as SupportCategory)}
                  className="ct-select"
                  aria-invalid={fieldErrors.category ? "true" : undefined}
                  aria-describedby={fieldErrors.category ? "support-category-error" : "support-category-help"}
                >
                  {SUPPORT_CATEGORIES.map((option) => (
                    <option key={option} value={option}>
                      {SUPPORT_CATEGORY_LABELS[option]}
                    </option>
                  ))}
                </select>
                {fieldErrors.category ? (
                  <p id="support-category-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                    {fieldErrors.category}
                  </p>
                ) : (
                  <p id="support-category-help" className="ct-help">
                    {SUPPORT_CATEGORY_DESCRIPTIONS[category]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="support-message" className="ct-label">
                  Mensagem
                </label>
                <textarea
                  id="support-message"
                  name="message"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="ct-textarea"
                  placeholder="Conte o que aconteceu ou envie sua sugestão…"
                  aria-invalid={fieldErrors.message ? "true" : undefined}
                  aria-describedby={fieldErrors.message ? "support-message-error" : "support-message-help"}
                />
                {fieldErrors.message ? (
                  <p id="support-message-error" className="mt-1 text-[0.8rem] text-red-300" role="alert">
                    {fieldErrors.message}
                  </p>
                ) : (
                  <p id="support-message-help" className="ct-help">
                    De 10 a 2000 caracteres. Não inclua senhas, códigos de acesso ou dados sensíveis.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                  {isPending ? (
                    <span
                      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                      aria-hidden="true"
                    />
                  ) : (
                    <i className="bi bi-send" aria-hidden="true" />
                  )}
                  {isPending ? "Enviando…" : "Enviar mensagem"}
                </button>
                <Link
                  href="/inicio"
                  className="text-xs font-semibold text-[var(--text-subtle)] transition-colors hover:text-[var(--brand-primary)]"
                >
                  Ir para minha área <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </form>
          </div>

          <div className="ct-card ct-card-pad">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-title text-lg font-bold text-white">Suas solicitações</h3>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  As respostas da administração ficam registradas aqui.
                </p>
              </div>
              <span className="pill pill-alt shrink-0">
                {messages.length} {messages.length === 1 ? "mensagem" : "mensagens"}
              </span>
            </div>

            {messages.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-6 text-center text-sm text-[var(--text-muted)]">
                Você ainda não enviou nenhuma mensagem de suporte ou feedback.
              </p>
            ) : (
              <ul className="mt-4 flex max-h-[32rem] flex-col gap-3 overflow-y-auto pr-1">
                {messages.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="pill pill-alt">
                        <i className={`bi ${supportCategoryIcon(item.category)}`} aria-hidden="true" />{" "}
                        {supportCategoryLabel(item.category)}
                      </span>
                      <span className={supportStatusPillClass(item.status)}>
                        {SUPPORT_STATUS_LABELS[item.status]}
                      </span>
                      <span className="ml-auto font-code text-[0.68rem] text-[var(--text-subtle)]">
                        {formatDateTimeBR(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-main)]">
                      {item.message}
                    </p>
                    {item.reply ? (
                      <div className="mt-3 rounded-lg border-l-2 border-[var(--brand-primary)] bg-[rgba(0,229,255,0.05)] p-3">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[var(--brand-primary)]">
                          <span>
                            <i className="bi bi-reply-fill" aria-hidden="true" /> Resposta da administração
                          </span>
                          {item.replied_at ? (
                            <span className="font-normal text-[var(--text-subtle)]">
                              {formatDateTimeBR(item.replied_at)}
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-main)]">
                          {item.reply}
                        </p>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

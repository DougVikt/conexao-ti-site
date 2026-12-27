"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CALENDAR_TYPES,
  CALENDAR_TYPE_KEYS,
  LOCAL_STORAGE_KEY,
  localDeadlineToEvent,
  type CalendarEventLike,
  type CalendarEventType,
} from "@/lib/calendar-types";
import {
  addDays,
  formatDateLongBR,
  formatMonthLabel,
  formatTime,
  parseIsoDate,
  weekdayLong,
} from "@/lib/format";
import {
  buildGoogleCalendarUrl,
  buildIcs,
  compareEvents,
  normalizeTime,
  parseStoredDeadlines,
  serializeLocalEvents,
  toIsoDateLocal,
  TYPE_FILTER_KEYS,
  WEEKDAY_HEADERS,
} from "./calendar-utils";

const MAX_LOCAL_EVENTS = 300;

interface DeadlineFormState {
  id: string | null;
  titulo: string;
  tipo: CalendarEventType;
  data: string;
  hora: string;
  disciplina: string;
  local: string;
  descricao: string;
}

function emptyForm(date: string): DeadlineFormState {
  return {
    id: null,
    titulo: "",
    tipo: "prova",
    data: date,
    hora: "",
    disciplina: "",
    local: "",
    descricao: "",
  };
}

function sourceLabel(source: CalendarEventLike["source"]): string {
  return source === "local" ? "Meu prazo" : "Global";
}

export function CalendarClient({
  globalEvents,
  today,
}: {
  globalEvents: CalendarEventLike[];
  today: string;
}) {
  const todayDate = parseIsoDate(today) ?? new Date();
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [localEvents, setLocalEvents] = useState<CalendarEventLike[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"all" | CalendarEventType>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "global" | "local">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DeadlineFormState>(() => emptyForm(today));
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Carrega prazos locais e deep link #AAAA-MM-DD após hidratar.
  useEffect(() => {
    try {
      setLocalEvents(parseStoredDeadlines(window.localStorage.getItem(LOCAL_STORAGE_KEY)));
    } catch {
      setLocalEvents([]);
    }
    setStorageReady(true);

    const applyHash = () => {
      const hash = (window.location.hash || "").replace(/^#/, "");
      if (parseIsoDate(hash)) {
        const date = parseIsoDate(hash)!;
        setSelectedDate(hash);
        setViewYear(date.getFullYear());
        setViewMonth(date.getMonth());
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  const persistLocalEvents = useCallback((next: CalendarEventLike[]): boolean => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serializeLocalEvents(next)));
      return true;
    } catch {
      return false;
    }
  }, []);

  const allEvents = useMemo(() => [...globalEvents, ...localEvents], [globalEvents, localEvents]);

  const visibleEvents = useMemo(() => {
    return allEvents
      .filter((event) => (typeFilter === "all" ? true : event.eventType === typeFilter))
      .filter((event) => (sourceFilter === "all" ? true : event.source === sourceFilter))
      .sort(compareEvents);
  }, [allEvents, typeFilter, sourceFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventLike[]>();
    for (const event of visibleEvents) {
      const list = map.get(event.date);
      if (list) list.push(event);
      else map.set(event.date, [event]);
    }
    return map;
  }, [visibleEvents]);

  const gridDates = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const start = addDays(first, -first.getDay());
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }, [viewYear, viewMonth]);

  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : [];
  const totalGlobal = globalEvents.length;
  const totalLocal = localEvents.length;

  function selectDate(iso: string, syncHash = true) {
    setSelectedDate(iso);
    if (syncHash && typeof window !== "undefined") {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${iso}`);
    }
    setConfirmDeleteId(null);
  }

  function changeMonth(offset: number) {
    const next = new Date(viewYear, viewMonth + offset, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function goToday() {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    selectDate(today);
  }

  function openCreateForm() {
    setMessage(null);
    setError(null);
    setFormError(null);
    setForm(emptyForm(selectedDate || today));
    setFormOpen(true);
  }

  function openEditForm(event: CalendarEventLike) {
    setMessage(null);
    setError(null);
    setFormError(null);
    setForm({
      id: event.id,
      titulo: event.title,
      tipo: event.eventType,
      data: event.date,
      hora: event.startTime ?? "",
      disciplina: event.subject ?? "",
      local: event.location ?? "",
      descricao: event.description ?? "",
    });
    setFormOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    const titulo = form.titulo.trim();
    if (!titulo) {
      setFormError("Preencha o título do prazo.");
      return;
    }
    if (!parseIsoDate(form.data)) {
      setFormError("Informe uma data válida.");
      return;
    }
    const hora = form.hora ? normalizeTime(form.hora) : null;
    if (form.hora && !hora) {
      setFormError("Informe um horário válido (HH:MM).");
      return;
    }

    const rawId = form.id ? (form.id.startsWith("local:") ? form.id.slice(6) : form.id) : null;
    const id = rawId ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const normalized = localDeadlineToEvent({
      id,
      titulo: titulo.slice(0, 120),
      tipo: form.tipo,
      data: form.data,
      hora,
      disciplina: form.disciplina.trim().slice(0, 80) || null,
      local: form.local.trim().slice(0, 120) || null,
      descricao: form.descricao.trim().slice(0, 400) || null,
    });

    const exists = localEvents.some((item) => item.id === normalized.id);
    if (!exists && localEvents.length >= MAX_LOCAL_EVENTS) {
      setFormError("Você atingiu o limite de 300 prazos pessoais. Exclua alguns para adicionar novos.");
      return;
    }
    const next = exists
      ? localEvents.map((item) => (item.id === normalized.id ? normalized : item))
      : [...localEvents, normalized];

    const saved = persistLocalEvents(next);
    setLocalEvents(next);
    const date = parseIsoDate(normalized.date)!;
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
    selectDate(normalized.date);
    setFormOpen(false);
    setForm(emptyForm(normalized.date));
    setFormError(null);
    setMessage(
      saved
        ? exists
          ? "Prazo atualizado."
          : "Prazo adicionado ao seu calendário."
        : "Prazo atualizado nesta sessão, mas o navegador bloqueou o salvamento no localStorage.",
    );
  }

  function handleDelete(event: CalendarEventLike) {
    setMessage(null);
    setError(null);
    const next = localEvents.filter((item) => item.id !== event.id);
    const saved = persistLocalEvents(next);
    setLocalEvents(next);
    setConfirmDeleteId(null);
    setMessage(saved ? "Prazo excluído." : "Prazo excluído desta sessão, mas o navegador bloqueou o salvamento.");
  }

  function handleExportIcs() {
    setMessage(null);
    setError(null);
    if (visibleEvents.length === 0) {
      setError("Não há eventos para exportar com os filtros atuais.");
      return;
    }
    try {
      const blob = new Blob([buildIcs(visibleEvents)], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "conexao-ti-calendario.ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Calendário exportado em .ics.");
    } catch {
      setError("Não foi possível gerar o arquivo .ics agora. Tente novamente.");
    }
  }

  const selectedDateLong = selectedDate ? `${weekdayLong(parseIsoDate(selectedDate) ?? new Date())}, ${formatDateLongBR(selectedDate)}` : "";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-eyebrow">
            <span className="section-eyebrow__num">{"//"}</span> Agenda
          </p>
          <h1 className="page-title mt-2">Calendário</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Eventos globais da comunidade e seus prazos pessoais (salvos apenas neste navegador).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={() => {
              if (formOpen && form.id === null) {
                setFormOpen(false);
              } else {
                openCreateForm();
              }
            }}
            aria-expanded={formOpen}
            aria-controls="prazo-form-panel"
          >
            <i className={`bi ${formOpen ? "bi-x-lg" : "bi-plus-lg"}`} aria-hidden="true" />
            {formOpen ? "Fechar formulário" : "Novo prazo"}
          </button>
          <button
            type="button"
            className="btn-cta-secondary btn-sm"
            onClick={handleExportIcs}
            disabled={visibleEvents.length === 0}
          >
            <i className="bi bi-download" aria-hidden="true" />
            Exportar .ics
          </button>
        </div>
      </header>

      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {formOpen ? (
        <section id="prazo-form-panel" className="ct-card ct-card-pad" aria-labelledby="prazo-form-title">
          <h2 id="prazo-form-title" className="font-title text-base font-bold text-white">
            {form.id ? "Editar prazo pessoal" : "Novo prazo pessoal"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Os prazos pessoais ficam somente no seu navegador (localStorage) e não são enviados para o servidor.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {formError ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor="prazo-titulo" className="ct-label">
                  Título
                </label>
                <input
                  id="prazo-titulo"
                  type="text"
                  required
                  maxLength={120}
                  value={form.titulo}
                  onChange={(event) => setForm((current) => ({ ...current, titulo: event.target.value }))}
                  className="ct-input"
                  placeholder="Ex.: Prova de Banco de Dados"
                />
              </div>
              <div>
                <label htmlFor="prazo-tipo" className="ct-label">
                  Tipo
                </label>
                <select
                  id="prazo-tipo"
                  value={form.tipo}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, tipo: event.target.value as CalendarEventType }))
                  }
                  className="ct-select"
                >
                  {CALENDAR_TYPE_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {CALENDAR_TYPES[key].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prazo-data" className="ct-label">
                  Data
                </label>
                <input
                  id="prazo-data"
                  type="date"
                  required
                  value={form.data}
                  onChange={(event) => setForm((current) => ({ ...current, data: event.target.value }))}
                  className="ct-input"
                />
              </div>
              <div>
                <label htmlFor="prazo-hora" className="ct-label">
                  Horário <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
                </label>
                <input
                  id="prazo-hora"
                  type="time"
                  value={form.hora}
                  onChange={(event) => setForm((current) => ({ ...current, hora: event.target.value }))}
                  className="ct-input"
                />
              </div>
              <div>
                <label htmlFor="prazo-disciplina" className="ct-label">
                  Disciplina <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
                </label>
                <input
                  id="prazo-disciplina"
                  type="text"
                  maxLength={80}
                  value={form.disciplina}
                  onChange={(event) => setForm((current) => ({ ...current, disciplina: event.target.value }))}
                  className="ct-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prazo-local" className="ct-label">
                  Local <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
                </label>
                <input
                  id="prazo-local"
                  type="text"
                  maxLength={120}
                  value={form.local}
                  onChange={(event) => setForm((current) => ({ ...current, local: event.target.value }))}
                  className="ct-input"
                  placeholder="Ex.: Bloco B, sala 12 ou Online"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prazo-descricao" className="ct-label">
                Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span>
              </label>
              <textarea
                id="prazo-descricao"
                rows={2}
                maxLength={400}
                value={form.descricao}
                onChange={(event) => setForm((current) => ({ ...current, descricao: event.target.value }))}
                className="ct-textarea"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm">
                <i className="bi bi-check2" aria-hidden="true" />
                {form.id ? "Salvar alterações" : "Salvar prazo"}
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => {
                  setFormOpen(false);
                  setFormError(null);
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Barra de filtros */}
      <section className="ct-card ct-card-pad flex flex-col gap-4" aria-label="Filtros do calendário">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">Origem:</span>
          {(
            [
              { key: "all", label: `Todos (${totalGlobal + totalLocal})` },
              { key: "global", label: `Globais (${totalGlobal})` },
              { key: "local", label: `Meus prazos (${totalLocal})` },
            ] as const
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              className="filter-chip"
              aria-pressed={sourceFilter === option.key}
              onClick={() => setSourceFilter(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[220px] flex-1 sm:max-w-xs">
            <label htmlFor="cal-type-filter" className="ct-label">
              Tipo de evento
            </label>
            <select
              id="cal-type-filter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as "all" | CalendarEventType)}
              className="ct-select"
            >
              {TYPE_FILTER_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key === "all" ? "Todos os tipos" : CALENDAR_TYPES[key].label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2 pb-1">
            {CALENDAR_TYPE_KEYS.map((key) => {
              const meta = CALENDAR_TYPES[key];
              return (
                <span key={key} className="pill pill-alt">
                  <i className={`bi ${meta.icon}`} aria-hidden="true" />
                  {meta.label}
                </span>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-[var(--text-subtle)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400" aria-hidden="true" /> Prazos locais (azul)
          </span>
          <span className="ml-4 inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" aria-hidden="true" /> Eventos globais
            (âmbar)
          </span>
        </p>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Calendário mensal */}
        <section className="ct-card ct-card-pad" aria-label="Calendário do mês">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-lg font-bold text-white">{formatMonthLabel(new Date(viewYear, viewMonth, 1))}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => changeMonth(-1)}
                aria-label="Mês anterior"
              >
                <i className="bi bi-chevron-left" aria-hidden="true" />
              </button>
              <button type="button" className="btn-cta-secondary btn-sm" onClick={goToday}>
                Hoje
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => changeMonth(1)}
                aria-label="Próximo mês"
              >
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="cal-grid mb-1" role="row">
            {WEEKDAY_HEADERS.map((day) => (
              <div key={day} className="cal-head" role="columnheader">
                {day}
              </div>
            ))}
          </div>

          <div className="cal-grid">
            {gridDates.map((date) => {
              const iso = toIsoDateLocal(date);
              const inMonth = date.getMonth() === viewMonth && date.getFullYear() === viewYear;
              const dayEvents = eventsByDate.get(iso) ?? [];
              const isToday = iso === today;
              const isSelected = iso === selectedDate;
              const classes = [
                "cal-cell",
                inMonth ? "" : "is-outside",
                isToday ? "is-today" : "",
                isSelected ? "is-selected" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={iso}
                  type="button"
                  className={classes}
                  onClick={() => selectDate(iso)}
                  aria-pressed={isSelected}
                  aria-label={`${formatDateLongBR(iso)}: ${dayEvents.length} ${
                    dayEvents.length === 1 ? "evento" : "eventos"
                  }`}
                >
                  <span className="cal-daynum">{date.getDate()}</span>
                  {dayEvents.slice(0, 2).map((event) => (
                    <span
                      key={event.id}
                      className={`cal-pill ${event.source === "local" ? "cal-pill--local" : "cal-pill--global"}`}
                    >
                      {event.startTime ? `${event.startTime} ` : ""}
                      {event.title}
                    </span>
                  ))}
                  {dayEvents.length > 2 ? (
                    <span className="cal-more">+{dayEvents.length - 2} mais</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {!storageReady ? (
            <p className="mt-3 text-xs text-[var(--text-subtle)]">Carregando seus prazos locais…</p>
          ) : null}
        </section>

        {/* Agenda do dia selecionado */}
        <section className="ct-card ct-card-pad flex flex-col gap-4" aria-labelledby="dia-selecionado-title">
          <div>
            <p className="section-eyebrow">Dia selecionado</p>
            <h2 id="dia-selecionado-title" className="mt-1.5 font-title text-base font-bold text-white">
              {selectedDateLong}
            </h2>
            {selectedDate ? (
              <button
                type="button"
                className="mt-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                onClick={() => {
                  selectDate(selectedDate);
                  openCreateForm();
                }}
              >
                + Adicionar prazo neste dia
              </button>
            ) : null}
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Nenhum evento ou prazo neste dia.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {selectedEvents.map((event) => {
                const meta = CALENDAR_TYPES[event.eventType] ?? CALENDAR_TYPES.outro;
                const isLocal = event.source === "local";
                const confirming = confirmDeleteId === event.id;
                return (
                  <li
                    key={event.id}
                    className={`rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-3 ${
                      isLocal ? "border-l-4 border-l-sky-400" : "border-l-4 border-l-amber-400"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`pill ${isLocal ? "pill-info" : "pill-warn"}`}>{sourceLabel(event.source)}</span>
                      <span className="pill pill-alt">
                        <i className={`bi ${meta.icon}`} aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span className="font-code text-[0.7rem] text-[var(--text-subtle)]">
                        {formatTime(event.startTime)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-title text-[0.98rem] font-bold leading-snug text-white">
                      {event.title}
                    </h3>
                    {event.subject ? (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        <i className="bi bi-book" aria-hidden="true" /> {event.subject}
                      </p>
                    ) : null}
                    {event.location ? (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        <i className="bi bi-geo-alt" aria-hidden="true" /> {event.location}
                      </p>
                    ) : null}
                    {event.description ? (
                      <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--text-muted)]">{event.description}</p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <a
                        href={buildGoogleCalendarUrl(event)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost btn-sm"
                      >
                        <i className="bi bi-google" aria-hidden="true" />
                        Google Agenda
                      </a>
                      {isLocal ? (
                        <>
                          <button
                            type="button"
                            className="btn-cta-secondary btn-sm"
                            onClick={() => openEditForm(event)}
                          >
                            <i className="bi bi-pencil" aria-hidden="true" />
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => setConfirmDeleteId(event.id)}
                            disabled={confirming}
                            aria-expanded={confirming}
                          >
                            <i className="bi bi-trash3" aria-hidden="true" />
                            Excluir
                          </button>
                        </>
                      ) : null}
                    </div>

                    {confirming ? (
                      <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group">
                        <span className="text-sm">Excluir o prazo “{event.title}”?</span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn-danger btn-sm"
                            onClick={() => handleDelete(event)}
                          >
                            Confirmar exclusão
                          </button>
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

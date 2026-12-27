"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import {
  deleteCalendarEventAction,
  saveCalendarEventAction,
} from "@/app/(app)/admin/calendario/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import {
  MONTH_NAMES,
  WEEKDAY_HEADERS,
  compareEvents,
  toIsoDateLocal,
} from "@/components/member/calendar-utils";
import {
  CALENDAR_TYPES,
  CALENDAR_TYPE_KEYS,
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

export interface AdminCalendarEventRow {
  id: string;
  title: string;
  event_type: CalendarEventType;
  event_date: string;
  start_time: string | null;
  subject: string | null;
  location: string | null;
  description: string | null;
}

interface CalendarManagerProps {
  events: AdminCalendarEventRow[];
  today: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create"; date: string } | { mode: "edit"; event: AdminCalendarEventRow };

function rowToEvent(row: AdminCalendarEventRow): CalendarEventLike {
  return {
    id: row.id,
    title: row.title,
    eventType: row.event_type,
    date: row.event_date,
    startTime: row.start_time ? row.start_time.slice(0, 5) : null,
    subject: row.subject,
    location: row.location,
    description: row.description,
    source: "global",
  };
}

export function CalendarManager({
  events,
  today,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
}: CalendarManagerProps) {
  const router = useRouter();
  const todayDate = parseIsoDate(today) ?? new Date();
  const [items, setItems] = useState(events);
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [typeFilter, setTypeFilter] = useState<"all" | CalendarEventType>("all");
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create", date: today } : { mode: "closed" },
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(events);
  }, [events]);

  const visible = useMemo(
    () =>
      items
        .filter((item) => (typeFilter === "all" ? true : item.event_type === typeFilter))
        .map(rowToEvent)
        .sort(compareEvents),
    [items, typeFilter],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEventLike[]>();
    for (const event of visible) {
      const list = map.get(event.date);
      if (list) list.push(event);
      else map.set(event.date, [event]);
    }
    return map;
  }, [visible]);

  const gridDates = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const start = addDays(first, -first.getDay());
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }, [viewYear, viewMonth]);

  const monthEvents = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    return visible.filter((event) => event.date.startsWith(prefix));
  }, [visible, viewYear, viewMonth]);

  const selectedEvents = byDate.get(selectedDate) ?? [];
  const editing = panel.mode === "edit" ? panel.event : null;

  function changeMonth(offset: number) {
    const next = new Date(viewYear, viewMonth + offset, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function goToday() {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedDate(today);
  }

  function openCreate(date = selectedDate || today) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "create", date });
  }

  function openEdit(row: AdminCalendarEventRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    setPanel({ mode: "edit", event: row });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveCalendarEventAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Evento salvo.");
        setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.message);
      }
    });
  }

  function handleDelete(id: string) {
    setMessage(null);
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteCalendarEventAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Evento excluído.");
        if (panel.mode === "edit" && panel.event.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  const selectedDateLong = selectedDate
    ? `${weekdayLong(parseIsoDate(selectedDate) ?? new Date())}, ${formatDateLongBR(selectedDate)}`
    : "";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="cal-admin-type" className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--text-subtle)]">
            Tipo:
          </label>
          <select
            id="cal-admin-type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as "all" | CalendarEventType)}
            className="ct-select max-w-[200px]"
          >
            <option value="all">Todos os tipos</option>
            {CALENDAR_TYPE_KEYS.map((key) => (
              <option key={key} value={key}>
                {CALENDAR_TYPES[key].label}
              </option>
            ))}
          </select>
          <span className="text-xs text-[var(--text-subtle)]">
            {items.length === 1 ? "1 evento global" : `${items.length} eventos globais`}
          </span>
        </div>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={() => openCreate()}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo evento
          </button>
        ) : null}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && Object.keys(fieldErrors).length === 0 ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {panel.mode !== "closed" ? (
        <section className="ct-card ct-card-pad" aria-labelledby="calendar-form-title">
          <h2 id="calendar-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar evento global" : "Novo evento global"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Eventos globais aparecem no calendário e na agenda de todos os usuários ativos. Prazos pessoais ficam no
            calendário de cada membro (localStorage).
          </p>
          <form key={editing?.id ?? `new-${panel.mode === "create" ? panel.date : ""}`} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor="cal-title" className="ct-label">Título</label>
                <input id="cal-title" name="title" type="text" required maxLength={140} defaultValue={editing?.title ?? ""} className="ct-input" aria-invalid={fieldErrors.title ? "true" : undefined} />
                {fieldErrors.title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.title}</p> : null}
              </div>
              <div>
                <label htmlFor="cal-type" className="ct-label">Tipo</label>
                <select id="cal-type" name="event_type" defaultValue={editing?.event_type ?? "prova"} className="ct-select">
                  {CALENDAR_TYPE_KEYS.map((key) => (
                    <option key={key} value={key}>{CALENDAR_TYPES[key].label}</option>
                  ))}
                </select>
                {fieldErrors.event_type ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.event_type}</p> : null}
              </div>
              <div>
                <label htmlFor="cal-date" className="ct-label">Data</label>
                <input
                  id="cal-date"
                  name="event_date"
                  type="date"
                  required
                  defaultValue={editing?.event_date ?? (panel.mode === "create" ? panel.date : today)}
                  className="ct-input"
                  aria-invalid={fieldErrors.event_date ? "true" : undefined}
                />
                {fieldErrors.event_date ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.event_date}</p> : null}
              </div>
              <div>
                <label htmlFor="cal-time" className="ct-label">Horário <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="cal-time" name="start_time" type="time" defaultValue={editing?.start_time?.slice(0, 5) ?? ""} className="ct-input" aria-invalid={fieldErrors.start_time ? "true" : undefined} />
                {fieldErrors.start_time ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.start_time}</p> : null}
              </div>
              <div>
                <label htmlFor="cal-subject" className="ct-label">Disciplina <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="cal-subject" name="subject" type="text" maxLength={140} defaultValue={editing?.subject ?? ""} className="ct-input" aria-invalid={fieldErrors.subject ? "true" : undefined} />
                {fieldErrors.subject ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.subject}</p> : null}
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="cal-location" className="ct-label">Local <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="cal-location" name="location" type="text" maxLength={140} defaultValue={editing?.location ?? ""} className="ct-input" placeholder="Ex.: Auditório ou Online" aria-invalid={fieldErrors.location ? "true" : undefined} />
                {fieldErrors.location ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.location}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="cal-description" className="ct-label">Descrição <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
              <textarea id="cal-description" name="description" rows={2} maxLength={1000} defaultValue={editing?.description ?? ""} className="ct-textarea" aria-invalid={fieldErrors.description ? "true" : undefined} />
              {fieldErrors.description ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.description}</p> : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Criar evento"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="ct-card ct-card-pad" aria-label="Calendário mensal de eventos globais">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-lg font-bold text-white">{formatMonthLabel(new Date(viewYear, viewMonth, 1))}</h2>
            <div className="flex items-center gap-1.5">
              <button type="button" className="btn-ghost btn-sm" onClick={() => changeMonth(-1)} aria-label="Mês anterior">
                <i className="bi bi-chevron-left" aria-hidden="true" />
              </button>
              <button type="button" className="btn-cta-secondary btn-sm" onClick={goToday}>Hoje</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => changeMonth(1)} aria-label="Próximo mês">
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="cal-grid mb-1" role="row">
            {WEEKDAY_HEADERS.map((day) => (
              <div key={day} className="cal-head" role="columnheader">{day}</div>
            ))}
          </div>
          <div className="cal-grid">
            {gridDates.map((date) => {
              const iso = toIsoDateLocal(date);
              const inMonth = date.getMonth() === viewMonth && date.getFullYear() === viewYear;
              const dayEvents = byDate.get(iso) ?? [];
              const isToday = iso === today;
              const isSelected = iso === selectedDate;
              return (
                <button
                  key={iso}
                  type="button"
                  className={["cal-cell", inMonth ? "" : "is-outside", isToday ? "is-today" : "", isSelected ? "is-selected" : ""].filter(Boolean).join(" ")}
                  onClick={() => {
                    setSelectedDate(iso);
                    setConfirmDeleteId(null);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${formatDateLongBR(iso)}: ${dayEvents.length} ${dayEvents.length === 1 ? "evento" : "eventos"}`}
                >
                  <span className="cal-daynum">{date.getDate()}</span>
                  {dayEvents.slice(0, 2).map((event) => (
                    <span key={event.id} className={`cal-pill ${CALENDAR_TYPES[event.eventType].softClass}`}>
                      {event.startTime ? `${event.startTime} ` : ""}
                      {event.title}
                    </span>
                  ))}
                  {dayEvents.length > 2 ? <span className="cal-more">+{dayEvents.length - 2} mais</span> : null}
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="font-title text-sm font-bold text-white">Eventos em {MONTH_NAMES[viewMonth]}</h3>
            {monthEvents.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">Nenhum evento global neste mês.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1.5">
                {monthEvents.map((event) => (
                  <li key={event.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <button
                      type="button"
                      className="font-code text-xs text-[var(--brand-primary)] hover:underline"
                      onClick={() => setSelectedDate(event.date)}
                    >
                      {formatDateLongBR(event.date)}
                    </button>
                    <span className="text-[var(--text-main)]">{event.title}</span>
                    <span className="pill pill-alt">{CALENDAR_TYPES[event.eventType].label}</span>
                    <span className="text-xs text-[var(--text-subtle)]">{formatTime(event.startTime)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="ct-card ct-card-pad flex flex-col gap-4" aria-labelledby="admin-dia-title">
          <div>
            <p className="section-eyebrow">Dia selecionado</p>
            <h2 id="admin-dia-title" className="mt-1.5 font-title text-base font-bold text-white">{selectedDateLong}</h2>
            {canCreate ? (
              <button
                type="button"
                className="mt-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                onClick={() => openCreate(selectedDate)}
              >
                + Novo evento neste dia
              </button>
            ) : null}
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Nenhum evento global neste dia.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {selectedEvents.map((event) => {
                const row = items.find((item) => item.id === event.id);
                if (!row) return null;
                const meta = CALENDAR_TYPES[event.eventType];
                const confirming = confirmDeleteId === event.id;
                const busy = isPending && deletingId === event.id;
                return (
                  <li key={event.id} className="rounded-xl border border-l-4 border-[var(--border-subtle)] border-l-amber-400 bg-white/[0.02] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="pill pill-alt">
                        <i className={`bi ${meta.icon}`} aria-hidden="true" /> {meta.label}
                      </span>
                      <span className="font-code text-[0.7rem] text-[var(--text-subtle)]">{formatTime(event.startTime)}</span>
                    </div>
                    <h3 className="mt-2 font-title text-[0.98rem] font-bold leading-snug text-white">{event.title}</h3>
                    {event.subject ? <p className="mt-0.5 text-xs text-[var(--text-muted)]"><i className="bi bi-book" aria-hidden="true" /> {event.subject}</p> : null}
                    {event.location ? <p className="mt-0.5 text-xs text-[var(--text-muted)]"><i className="bi bi-geo-alt" aria-hidden="true" /> {event.location}</p> : null}
                    {event.description ? <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--text-muted)]">{event.description}</p> : null}

                    {canUpdate || canDelete ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {canUpdate ? (
                          <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(row)} disabled={isPending}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmDeleteId(row.id)} disabled={busy || confirming} aria-expanded={confirming}>
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                    ) : null}

                    {confirming ? (
                      <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group">
                        <span className="text-sm">Excluir o evento “{row.title}”?</span>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(row.id)} disabled={busy} aria-busy={busy}>
                            {busy ? "Excluindo…" : "Confirmar exclusão"}
                          </button>
                          <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)} disabled={busy}>Cancelar</button>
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

      {items.length === 0 ? (
        <AdminEmptyState
          icon="bi-calendar3"
          title="Nenhum evento global cadastrado"
          description="Crie provas, trabalhos, eventos e atividades para aparecerem no calendário e na agenda dos membros."
        />
      ) : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CALENDAR_TYPES,
  LOCAL_STORAGE_KEY,
  localDeadlineToEvent,
  normalizeCalendarType,
  type CalendarEventLike,
  type LocalDeadline,
} from "@/lib/calendar-types";
import { formatTime, parseIsoDate, weekdayShort } from "@/lib/format";

const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function compareEvents(a: CalendarEventLike, b: CalendarEventLike): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const ta = a.startTime ?? "00:00";
  const tb = b.startTime ?? "00:00";
  return ta.localeCompare(tb);
}

function readLocalDeadlines(): CalendarEventLike[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const events: CalendarEventLike[] = [];
    for (const item of parsed as Partial<LocalDeadline>[]) {
      if (!item || typeof item !== "object") continue;
      if (typeof item.id !== "string" || typeof item.titulo !== "string" || typeof item.data !== "string") continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(item.data)) continue;
      events.push(
        localDeadlineToEvent({
          id: item.id,
          titulo: item.titulo,
          tipo: normalizeCalendarType(item.tipo),
          data: item.data,
          hora: typeof item.hora === "string" ? item.hora : null,
          disciplina: typeof item.disciplina === "string" ? item.disciplina : null,
          local: typeof item.local === "string" ? item.local : null,
          descricao: typeof item.descricao === "string" ? item.descricao : null,
        }),
      );
    }
    return events;
  } catch {
    return [];
  }
}

interface HomeAgendaCardProps {
  globalEvents: CalendarEventLike[];
  /** Data de hoje (YYYY-MM-DD) no fuso de São Paulo, calculada no servidor. */
  today: string;
}

/** Card "Próximos eventos" da home logada: mescla eventos globais + prazos locais. */
export function HomeAgendaCard({ globalEvents, today }: HomeAgendaCardProps) {
  const [localEvents, setLocalEvents] = useState<CalendarEventLike[]>([]);

  useEffect(() => {
    const sync = () => setLocalEvents(readLocalDeadlines());
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const upcoming = useMemo(() => {
    return [...globalEvents, ...localEvents]
      .filter((event) => event.date >= today)
      .sort(compareEvents)
      .slice(0, 5);
  }, [globalEvents, localEvents, today]);

  return (
    <section className="ct-card ct-card-pad" aria-labelledby="agenda-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="agenda-title" className="font-title text-lg font-bold text-white">
            Próximos eventos
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-subtle)]">
            Eventos globais em âmbar · seus prazos locais em azul
          </p>
        </div>
        <Link href="/inicio/calendario" className="btn-ghost btn-sm">
          <i className="bi bi-calendar3" aria-hidden="true" />
          Abrir calendário
        </Link>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nenhum evento ou prazo próximo.{" "}
          <Link href="/inicio/calendario" className="font-semibold text-[var(--brand-primary)] hover:underline">
            Abrir calendário
          </Link>
        </p>
      ) : (
        <ul className="grid gap-2.5">
          {upcoming.map((event) => {
            const parsed = parseIsoDate(event.date);
            const meta = CALENDAR_TYPES[event.eventType];
            const isLocal = event.source === "local";
            return (
              <li key={event.id}>
                <Link
                  href={`/inicio/calendario#${event.date}`}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-[var(--border-active)] hover:bg-white/[0.04]"
                >
                  <span
                    className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center ${
                      isLocal
                        ? "border-sky-400/40 bg-sky-400/10 text-sky-200"
                        : "border-amber-400/40 bg-amber-400/10 text-amber-200"
                    }`}
                    aria-hidden="true"
                  >
                    <span className="font-code text-lg font-bold leading-none">{parsed ? parsed.getDate() : "--"}</span>
                    <span className="mt-0.5 text-[0.62rem] uppercase leading-none">
                      {parsed ? `${weekdayShort(parsed)} · ${MONTHS_SHORT[parsed.getMonth()]}` : ""}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[var(--text-main)]">{event.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <i className={`bi ${meta.icon}`} aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span>{event.startTime ? formatTime(event.startTime) : "Dia inteiro"}</span>
                      {event.subject ? <span className="truncate">· {event.subject}</span> : null}
                      <span className={`pill ${isLocal ? "pill-info" : "pill-warn"}`}>{isLocal ? "Meu prazo" : "Global"}</span>
                    </span>
                  </span>
                  <i className="bi bi-chevron-right shrink-0 text-[var(--text-subtle)]" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

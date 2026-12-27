import {
  CALENDAR_TYPES,
  isIsoDate,
  localDeadlineToEvent,
  normalizeCalendarType,
  type CalendarEventLike,
  type CalendarEventType,
  type LocalDeadline,
} from "@/lib/calendar-types";
import { addDays, parseIsoDate } from "@/lib/format";

export const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

export const WEEKDAY_HEADERS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toIsoDateLocal(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function normalizeTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : null;
}

/** Lê e normaliza prazos pessoais do localStorage (aceita os 4 tipos antigos). */
export function parseStoredDeadlines(raw: string | null): CalendarEventLike[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const events: CalendarEventLike[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const titulo = typeof record.titulo === "string" ? record.titulo.trim().slice(0, 120) : "";
    if (!titulo || !isIsoDate(record.data)) continue;
    const id =
      typeof record.id === "string" && record.id.trim().length > 0
        ? record.id.trim().slice(0, 80)
        : `p-${events.length}-${Math.random().toString(36).slice(2, 8)}`;
    events.push(
      localDeadlineToEvent({
        id: id.startsWith("local:") ? id.slice(6) : id,
        titulo,
        tipo: normalizeCalendarType(record.tipo),
        data: record.data,
        hora: normalizeTime(record.hora),
        disciplina: cleanText(record.disciplina, 80),
        local: cleanText(record.local, 120),
        descricao: cleanText(record.descricao, 400),
      }),
    );
  }
  return events;
}

/** Serializa prazos pessoais no formato LocalDeadline para o localStorage. */
export function serializeLocalEvents(events: CalendarEventLike[]): LocalDeadline[] {
  return events
    .filter((event) => event.source === "local")
    .map((event) => ({
      id: event.id.startsWith("local:") ? event.id.slice(6) : event.id,
      titulo: event.title.slice(0, 120),
      tipo: event.eventType,
      data: event.date,
      hora: event.startTime ?? null,
      disciplina: event.subject,
      local: event.location,
      descricao: event.description,
    }));
}

export function compareEvents(a: CalendarEventLike, b: CalendarEventLike): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const ta = a.startTime ?? "00:00";
  const tb = b.startTime ?? "00:00";
  if (ta !== tb) return ta.localeCompare(tb);
  return a.title.localeCompare(b.title, "pt-BR");
}

function gcalDate(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

function gcalDateTime(date: Date): string {
  return `${gcalDate(date)}T${pad2(date.getHours())}${pad2(date.getMinutes())}00`;
}

export function buildGoogleCalendarUrl(event: CalendarEventLike): string {
  const date = parseIsoDate(event.date);
  if (!date) return "#";
  let start: string;
  let end: string;
  if (event.startTime) {
    const [hours, minutes] = event.startTime.split(":").map(Number);
    const startDate = new Date(date);
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    start = gcalDateTime(startDate);
    end = gcalDateTime(endDate);
  } else {
    start = gcalDate(date);
    end = gcalDate(addDays(date, 1));
  }
  const meta = CALENDAR_TYPES[event.eventType] ?? CALENDAR_TYPES.outro;
  const details = [
    meta.label,
    event.subject,
    event.description,
    event.source === "global" ? "Evento oficial da Conexão TI" : "Adicionado pelo calendário da Conexão TI",
  ]
    .filter(Boolean)
    .join("\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    details,
    ...(event.location ? { location: event.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function icsEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function icsDate(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

function icsDateTime(date: Date): string {
  return `${icsDate(date)}T${pad2(date.getHours())}${pad2(date.getMinutes())}00`;
}

function icsStamp(date: Date): string {
  return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;
}

export function buildIcs(events: CalendarEventLike[]): string {
  const stamp = icsStamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Conexao TI//Calendario Academico//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Conexão TI — Calendário",
  ];
  for (const event of events) {
    const date = parseIsoDate(event.date);
    if (!date) continue;
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${icsEscape(event.id)}@conexao-ti`);
    lines.push(`DTSTAMP:${stamp}`);
    if (event.startTime) {
      const [hours, minutes] = event.startTime.split(":").map(Number);
      const start = new Date(date);
      start.setHours(hours, minutes, 0, 0);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      lines.push(`DTSTART:${icsDateTime(start)}`);
      lines.push(`DTEND:${icsDateTime(end)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${icsDate(date)}`);
      lines.push(`DTEND;VALUE=DATE:${icsDate(addDays(date, 1))}`);
    }
    lines.push(`SUMMARY:${icsEscape(event.title)}`);
    const meta = CALENDAR_TYPES[event.eventType] ?? CALENDAR_TYPES.outro;
    const description = [meta.label, event.subject, event.description].filter(Boolean).join(" — ");
    if (description) lines.push(`DESCRIPTION:${icsEscape(description)}`);
    if (event.location) lines.push(`LOCATION:${icsEscape(event.location)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export const TYPE_FILTER_KEYS: ("all" | CalendarEventType)[] = [
  "all",
  "prova",
  "trabalho",
  "evento",
  "atividade",
  "materia",
  "outro",
];

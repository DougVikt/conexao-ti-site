// Mapa único dos 6 tipos de evento (globais e prazos locais) — seção 6.6.
// Os 4 valores antigos do legado (prova/trabalho/evento/outro) seguem válidos.

export type CalendarEventType = "prova" | "trabalho" | "evento" | "atividade" | "materia" | "outro";

export interface CalendarTypeMeta {
  label: string;
  icon: string;
  color: string;
  /** Classe de pill para eventos globais (amarelo/laranja) x locais (azul/verde). */
  softClass: string;
}

export const CALENDAR_TYPES: Record<CalendarEventType, CalendarTypeMeta> = {
  prova: { label: "Prova", icon: "bi-clipboard-check", color: "#f87171", softClass: "cal-pill--global" },
  trabalho: { label: "Trabalho", icon: "bi-journal-code", color: "#fb923c", softClass: "cal-pill--global" },
  evento: { label: "Evento", icon: "bi-calendar-event", color: "#fbbf24", softClass: "cal-pill--global" },
  atividade: { label: "Atividade", icon: "bi-pencil-square", color: "#facc15", softClass: "cal-pill--global" },
  materia: { label: "Matéria", icon: "bi-book", color: "#fdba74", softClass: "cal-pill--global" },
  outro: { label: "Outro", icon: "bi-bookmark", color: "#f59e0b", softClass: "cal-pill--global" },
};

export const CALENDAR_TYPE_KEYS = Object.keys(CALENDAR_TYPES) as CalendarEventType[];

const LEGACY_TYPE_ALIASES: Record<string, CalendarEventType> = {
  prova: "prova",
  trabalho: "trabalho",
  evento: "evento",
  outro: "outro",
  atividade: "atividade",
  materia: "materia",
  "matéria": "materia",
};

export function normalizeCalendarType(value: unknown): CalendarEventType {
  if (typeof value !== "string") return "outro";
  return LEGACY_TYPE_ALIASES[value.trim().toLowerCase()] ?? "outro";
}

export function calendarTypeMeta(value: unknown): CalendarTypeMeta {
  return CALENDAR_TYPES[normalizeCalendarType(value)];
}

export interface CalendarEventLike {
  id: string;
  title: string;
  eventType: CalendarEventType;
  date: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM ou null (dia inteiro)
  subject: string | null;
  location: string | null;
  description: string | null;
  source: "global" | "local";
}

export interface LocalDeadline {
  id: string;
  titulo: string;
  tipo: CalendarEventType;
  data: string;
  hora?: string | null;
  disciplina?: string | null;
  local?: string | null;
  descricao?: string | null;
}

export const LOCAL_STORAGE_KEY = "conexao-ti:prazos:v1";

export function localDeadlineToEvent(item: LocalDeadline): CalendarEventLike {
  return {
    id: `local:${item.id}`,
    title: item.titulo,
    eventType: normalizeCalendarType(item.tipo),
    date: item.data,
    startTime: item.hora ? item.hora.slice(0, 5) : null,
    subject: item.disciplina ?? null,
    location: item.local ?? null,
    description: item.descricao ?? null,
    source: "local",
  };
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00`));
}

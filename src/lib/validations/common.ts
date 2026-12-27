import { z } from "zod";

export const uuidField = (message = "Identificador inválido.") => z.string().trim().pipe(z.uuid(message));

export function requiredText(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .min(min, `${label} deve ter pelo menos ${min} caractere${min === 1 ? "" : "s"}.`)
    .max(max, `${label} deve ter no máximo ${max} caracteres.`);
}

export function optionalText(max: number, label: string) {
  return z
    .string()
    .trim()
    .max(max, `${label} deve ter no máximo ${max} caracteres.`)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null));
}

/** URL absoluta https (links externos). Vazio vira null. */
export function optionalHttpsUrl(max = 500) {
  return z
    .string()
    .trim()
    .max(max, "O endereço é muito longo.")
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null))
    .refine((value) => value === null || /^https:\/\/[^\s]+$/i.test(value), {
      message: "Informe um endereço https:// válido.",
    });
}

/** URL absoluta https ou caminho interno começando com "/". Vazio vira null. */
export function optionalSiteOrHttpsUrl(max = 500, label = "Endereço") {
  return z
    .string()
    .trim()
    .max(max, `${label} é muito longo.`)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null))
    .refine((value) => value === null || /^https:\/\/[^\s]+$/i.test(value) || /^\/(?!\/)[^\s]*$/.test(value), {
      message: `${label} deve começar com https:// ou / (caminho interno).`,
    });
}

export function requiredHttpsUrl(max = 500, label = "Endereço") {
  return z
    .string()
    .trim()
    .min(1, `Informe ${label}.`)
    .max(max, `${label} é muito longo.`)
    .refine((value) => /^https:\/\/[^\s]+$/i.test(value), {
      message: `Informe um endereço https:// válido.`,
    });
}

/** Aceita número vindo de input (string) ou number; vazio vira null/undefined. */
export function integerField(options: { min: number; max: number; label: string; optional?: boolean }) {
  const base = z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((value) => (value === undefined || value === null || value === "" ? null : Number(value)))
    .refine((value) => value === null || (Number.isInteger(value) && value >= options.min && value <= options.max), {
      message: `${options.label} deve ser um número inteiro entre ${options.min} e ${options.max}.`,
    });
  return base;
}

export function isoDateField(label = "Data") {
  return z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} inválida.`)
    .refine((value) => {
      const [y, m, d] = value.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
    }, `${label} inválida.`);
}

export function optionalTimeField() {
  return z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value.slice(0, 5) : null))
    .refine((value) => value === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), {
      message: "Horário inválido. Use HH:MM.",
    });
}

/**
 * Converte "YYYY-MM-DDTHH:mm" (datetime-local sem fuso) interpretado em
 * America/Sao_Paulo (UTC-03:00, sem horário de verão desde 2019) para ISO UTC.
 */
export function parseSaoPauloLocalDateTime(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d, hh, mm, ss] = match;
  const check = new Date(Number(y), Number(m) - 1, Number(d));
  if (
    check.getFullYear() !== Number(y) ||
    check.getMonth() !== Number(m) - 1 ||
    check.getDate() !== Number(d) ||
    Number(hh) > 23 ||
    Number(mm) > 59
  ) {
    return null;
  }
  const date = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss ?? "00"}-03:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseCommaList(value: string | null | undefined, maxItems = 12): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of value.split(",")) {
    const item = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
    if (result.length >= maxItems) break;
  }
  return result;
}

import { z } from "zod";
import { integerField, optionalText, requiredHttpsUrl, requiredText, uuidField } from "./common";

export const COURSE_AREAS_ENUM = ["dev", "dados", "infra", "seguranca", "gestao"] as const;
export const DEGREE_TYPES = ["tecnologo", "bacharelado"] as const;

export const courseSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  name: requiredText(2, 140, "O nome"),
  slug: optionalText(120, "O slug").refine((value) => value === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "O slug deve usar letras minúsculas, números e hífens.",
  }),
  degree_type: z.enum(DEGREE_TYPES, { message: "Tipo de graduação inválido." }),
  semesters: z
    .string()
    .trim()
    .min(1, "Informe a duração em semestres.")
    .transform((value) => Number(value))
    .refine((value) => Number.isInteger(value) && value >= 1 && value <= 16, {
      message: "A duração deve ser um número de semestres entre 1 e 16.",
    }),
  area: z.enum(COURSE_AREAS_ENUM, { message: "Área inválida." }),
  icon: optionalText(60, "O ícone").refine((value) => value === null || /^bi-[a-z0-9-]+$/.test(value), {
    message: "Use uma classe do Bootstrap Icons, como bi-mortarboard.",
  }),
  summary: optionalText(500, "O resumo"),
  objective: optionalText(2000, "O objetivo"),
  example_project: optionalText(1000, "O projeto de exemplo"),
  work_areas: optionalText(1000, "As áreas de atuação"),
  strengths: optionalText(1000, "Os pontos fortes"),
  display_order: integerField({ min: 0, max: 999, label: "A ordem" }).transform((v) => v ?? 0),
  curriculum: optionalText(5000, "A grade curricular"),
});

export const COMPLEMENTARY_CATEGORIES_ENUM = [
  "programacao",
  "dados",
  "infra",
  "seguranca",
  "gestao",
  "ingles",
  "design",
] as const;

export const ACCESS_TYPES = ["gratuito", "freemium", "pago"] as const;

export const complementaryCourseSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  title: requiredText(2, 160, "O título"),
  platform: requiredText(2, 80, "A plataforma"),
  category: z.enum(COMPLEMENTARY_CATEGORIES_ENUM, { message: "Categoria inválida." }),
  description: requiredText(10, 800, "A descrição"),
  level: optionalText(60, "O nível"),
  duration_label: optionalText(80, "A duração"),
  access_type: z.enum(ACCESS_TYPES, { message: "Tipo de acesso inválido." }),
  language: optionalText(40, "O idioma"),
  url: requiredHttpsUrl(500, "o link"),
  is_active: z.boolean(),
  tags: optionalText(300, "As tags"),
});

export const libraryItemSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  title: requiredText(2, 120, "O título"),
  slug: optionalText(120, "O slug").refine((value) => value === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "O slug deve usar letras minúsculas, números e hífens.",
  }),
  description: optionalText(600, "A descrição"),
  display_order: integerField({ min: 0, max: 999, label: "A ordem" }).transform((v) => v ?? 0),
});

export const libraryFileUploadSchema = z.object({
  library_item_id: uuidField("Selecione um item da biblioteca."),
  title: requiredText(2, 140, "O título do arquivo"),
});

export function parseCurriculumLines(value: string | null | undefined): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const items: string[] = [];
  for (const raw of value.split(/\r?\n/)) {
    const item = raw.trim().replace(/^[-•*]\s*/, "").slice(0, 160);
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
    if (items.length >= 80) break;
  }
  return items;
}

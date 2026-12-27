import { z } from "zod";
import {
  integerField,
  isoDateField,
  optionalHttpsUrl,
  optionalSiteOrHttpsUrl,
  optionalText,
  optionalTimeField,
  parseSaoPauloLocalDateTime,
  requiredText,
  uuidField,
} from "./common";

/* -------------------------------------------------------------------------- */
/* Posts                                                                      */
/* -------------------------------------------------------------------------- */

export const postSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  title: requiredText(3, 160, "O título"),
  excerpt: optionalText(300, "O resumo"),
  content: requiredText(10, 50000, "O conteúdo"),
  cover_image_url: optionalSiteOrHttpsUrl(500, "A imagem de capa"),
  status: z.enum(["rascunho", "publicado"], { message: "Status inválido." }),
});

/* -------------------------------------------------------------------------- */
/* Canais sociais                                                             */
/* -------------------------------------------------------------------------- */

export const channelSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  name: requiredText(2, 100, "O nome"),
  handle: optionalText(100, "O identificador"),
  url: z
    .string()
    .trim()
    .min(1, "Informe o endereço.")
    .max(500, "O endereço é muito longo.")
    .refine((value) => /^https:\/\/[^\s]+$/i.test(value) || /^\/(?!\/)[^\s]*$/.test(value), {
      message: "Informe um endereço https:// ou um caminho interno começando com /.",
    }),
  icon: optionalText(60, "O ícone").refine((value) => value === null || /^bi-[a-z0-9-]+$/.test(value), {
    message: "Use uma classe do Bootstrap Icons, como bi-instagram.",
  }),
  badge: optionalText(80, "A tagline"),
  description: optionalText(500, "A descrição"),
  cta: optionalText(80, "O texto do botão"),
  display_order: integerField({ min: 0, max: 999, label: "A ordem" }).transform((v) => v ?? 0),
  is_active: z.boolean(),
});

/* -------------------------------------------------------------------------- */
/* Equipe / ADMs                                                              */
/* -------------------------------------------------------------------------- */

export const teamMemberSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  name: requiredText(2, 100, "O nome"),
  role_title: requiredText(2, 100, "O cargo"),
  bio: optionalText(600, "A biografia"),
  initials: optionalText(3, "As iniciais").refine((value) => value === null || /^[A-Za-zÀ-ÿ]{1,3}$/.test(value), {
    message: "Use até 3 letras nas iniciais.",
  }),
  photo_url: optionalSiteOrHttpsUrl(500, "A foto"),
  github_url: optionalHttpsUrl(),
  linkedin_url: optionalHttpsUrl(),
  instagram_url: optionalHttpsUrl(),
  display_order: integerField({ min: 0, max: 999, label: "A ordem" }).transform((v) => v ?? 0),
  is_active: z.boolean(),
  tags: optionalText(300, "As tags"),
});

/* -------------------------------------------------------------------------- */
/* Avisos (TTL obrigatório)                                                   */
/* -------------------------------------------------------------------------- */

export const noticeSchema = z
  .object({
    id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
    title: requiredText(3, 140, "O título"),
    content: requiredText(5, 20000, "O conteúdo"),
    expires_at: z
      .string()
      .trim()
      .min(1, "Informe a data de expiração.")
      .refine((value) => parseSaoPauloLocalDateTime(value) !== null, "Data de expiração inválida."),
  })
  .superRefine((data, ctx) => {
    const parsed = parseSaoPauloLocalDateTime(data.expires_at);
    if (parsed && parsed.getTime() <= Date.now() - 60_000) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "A expiração deve ser uma data futura.",
      });
    }
  });

/* -------------------------------------------------------------------------- */
/* Calendário (eventos globais)                                               */
/* -------------------------------------------------------------------------- */

export const CALENDAR_EVENT_TYPES = ["prova", "trabalho", "evento", "atividade", "materia", "outro"] as const;

export const calendarEventSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  title: requiredText(2, 140, "O título"),
  event_type: z.enum(CALENDAR_EVENT_TYPES, { message: "Tipo de evento inválido." }),
  event_date: isoDateField("Data do evento"),
  start_time: optionalTimeField(),
  subject: optionalText(140, "A disciplina"),
  location: optionalText(140, "O local"),
  description: optionalText(1000, "A descrição"),
});

import { z } from "zod";
import {
  FORUM_BIO_MAX,
  FORUM_BODY_MAX,
  FORUM_BODY_MIN,
  FORUM_MAX_TAGS,
  FORUM_REASON_MAX,
  FORUM_REASON_MIN,
  FORUM_SIGNATURE_MAX,
  FORUM_TAG_MAX_LENGTH,
  FORUM_TITLE_MAX,
  FORUM_TITLE_MIN,
  FORUM_TOPIC_TYPES,
} from "@/lib/forum";
import { integerField, optionalText, requiredText, uuidField } from "./common";

const optionalUuid = () =>
  uuidField("Identificador inválido.")
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? value : undefined));

const nullableUuid = () =>
  uuidField("Identificador inválido.")
    .optional()
    .or(z.literal(""))
    .transform((value) => (value ? value : null));

export const forumTopicSchema = z.object({
  category_id: uuidField("Selecione um fórum."),
  title: requiredText(FORUM_TITLE_MIN, FORUM_TITLE_MAX, "O título"),
  type: z.enum(FORUM_TOPIC_TYPES, { message: "Tipo de tópico inválido." }),
  tags: z
    .array(z.string().trim().max(FORUM_TAG_MAX_LENGTH, `Cada tag deve ter no máximo ${FORUM_TAG_MAX_LENGTH} caracteres.`))
    .max(FORUM_MAX_TAGS, `Use no máximo ${FORUM_MAX_TAGS} tags.`)
    .transform((tags) => Array.from(new Set(tags.filter((tag) => tag.length > 0)))),
  body: requiredText(FORUM_BODY_MIN, FORUM_BODY_MAX, "A mensagem"),
});

export const forumReplySchema = z.object({
  topic_id: uuidField("Tópico inválido."),
  reply_to: nullableUuid(),
  body: requiredText(FORUM_BODY_MIN, FORUM_BODY_MAX, "A mensagem"),
});

export const forumEditPostSchema = z.object({
  post_id: uuidField("Mensagem inválida."),
  title: optionalText(FORUM_TITLE_MAX, "O título").refine(
    (value) => value === null || value.length >= FORUM_TITLE_MIN,
    { message: `O título deve ter pelo menos ${FORUM_TITLE_MIN} caracteres.` },
  ),
  body: requiredText(FORUM_BODY_MIN, FORUM_BODY_MAX, "A mensagem"),
});

export const forumProfileSchema = z.object({
  bio: optionalText(FORUM_BIO_MAX, "A biografia").transform((value) => value ?? ""),
  signature: optionalText(FORUM_SIGNATURE_MAX, "A assinatura").transform((value) => value ?? ""),
});

export const forumReportSchema = z.object({
  post_id: uuidField("Mensagem inválida."),
  reason: requiredText(FORUM_REASON_MIN, FORUM_REASON_MAX, "O motivo"),
});

export const forumWarnSchema = z.object({
  user_id: uuidField("Selecione um membro."),
  reason: requiredText(FORUM_REASON_MIN, FORUM_REASON_MAX, "O motivo"),
});

export const FORUM_TOPIC_MODERATION_ACTIONS = [
  "toggle_pinned",
  "toggle_locked",
  "toggle_hidden",
  "toggle_announcement",
  "move",
  "set_solved",
] as const;

export type ForumTopicModerationAction = (typeof FORUM_TOPIC_MODERATION_ACTIONS)[number];

export const forumModerationSchema = z
  .object({
    topic_id: uuidField("Tópico inválido."),
    action: z.enum(FORUM_TOPIC_MODERATION_ACTIONS, { message: "Ação de moderação inválida." }),
    value: optionalText(100, "O valor"),
  })
  .superRefine((data, ctx) => {
    if (data.action === "move") {
      if (!data.value || !z.uuid().safeParse(data.value).success) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Selecione o fórum de destino." });
      }
    }
    if (data.action === "set_solved" && data.value !== "true" && data.value !== "false") {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Valor inválido para marcar como resolvido." });
    }
  });

export const forumReportResolveSchema = z.object({
  report_id: uuidField("Denúncia inválida."),
  status: z.enum(["aberta", "resolvida"], { message: "Situação inválida." }),
});

export const forumCategorySchema = z.object({
  id: optionalUuid(),
  name: requiredText(3, 60, "O nome"),
  slug: optionalText(60, "O slug").refine(
    (value) => value === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
    { message: "O slug deve usar letras minúsculas, números e hífens." },
  ),
  description: optionalText(200, "A descrição"),
  rules: optionalText(1000, "As regras"),
  parent_id: nullableUuid(),
  position: integerField({ min: 0, max: 999, label: "A ordem" }).transform((value) => value ?? 0),
  is_hidden: z.boolean(),
  is_archived: z.boolean(),
  staff_only: z.boolean(),
});

export type ForumTopicInput = z.infer<typeof forumTopicSchema>;
export type ForumReplyInput = z.infer<typeof forumReplySchema>;
export type ForumCategoryInput = z.infer<typeof forumCategorySchema>;

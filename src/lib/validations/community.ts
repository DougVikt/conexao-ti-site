import { z } from "zod";
import { SUPPORT_CATEGORIES, SUPPORT_STATUSES } from "@/lib/support";
import { integerField, optionalText, requiredText, uuidField } from "./common";

export const QUESTION_VISIBILITIES = ["public", "admins", "super_admin"] as const;

export const questionSubmissionSchema = z.object({
  category_id: uuidField("Selecione uma categoria."),
  question: requiredText(10, 1000, "A pergunta"),
});

export const questionAdminSchema = z
  .object({
    id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
    category_id: uuidField("Selecione uma categoria."),
    question: requiredText(10, 1000, "A pergunta"),
    answer: optionalText(10000, "A resposta"),
    visibility: z.enum(QUESTION_VISIBILITIES, { message: "Visibilidade inválida." }),
    author_label: optionalText(80, "O autor"),
  })
  .superRefine((data, ctx) => {
    if (data.visibility === "public" && (!data.answer || data.answer.trim().length === 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["answer"],
        message: "Para publicar a pergunta é obrigatório preencher a resposta.",
      });
    }
  });

export const questionCategorySchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  label: requiredText(2, 60, "O nome da categoria"),
  slug: optionalText(80, "O slug").refine((value) => value === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "O slug deve usar letras minúsculas, números e hífens.",
  }),
  display_order: integerField({ min: 0, max: 999, label: "A ordem" }).transform((v) => v ?? 0),
  is_active: z.boolean(),
});

export const supportMessageSchema = z.object({
  category: z.enum(SUPPORT_CATEGORIES, { message: "Selecione o tipo de mensagem." }),
  message: requiredText(10, 2000, "A mensagem"),
});

export const supportReplySchema = z
  .object({
    id: uuidField("Mensagem inválida."),
    status: z.enum(SUPPORT_STATUSES, { message: "Status inválido." }),
    reply: optionalText(2000, "A resposta"),
  })
  .superRefine((data, ctx) => {
    if (data.status === "respondido" && !data.reply) {
      ctx.addIssue({
        code: "custom",
        path: ["reply"],
        message: "Preencha a resposta antes de marcar como respondido.",
      });
    }
  });

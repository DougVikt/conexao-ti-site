import { z } from "zod";
import { ADMIN_MODULES } from "@/lib/auth/permissions";
import { integerField, optionalText, requiredText, uuidField } from "./common";

export const groupSchema = z.object({
  id: uuidField().optional().or(z.literal("")).transform((v) => v || undefined),
  name: requiredText(2, 80, "O nome do grupo"),
  slug: optionalText(80, "O slug").refine((value) => value === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "O slug deve usar letras minúsculas, números e hífens.",
  }),
  description: optionalText(300, "A descrição"),
});

export const accessKeySchema = z
  .object({
    type: z.enum(["grupo", "admin"], { message: "Tipo de chave inválido." }),
    group_id: optionalText(64, "O grupo"),
    expires_value: z
      .string()
      .trim()
      .min(1, "Informe a validade.")
      .transform((value) => Number(value))
      .refine((value) => Number.isInteger(value) && value >= 1, { message: "A validade deve ser um número inteiro positivo." }),
    max_uses: integerField({ min: 1, max: 100000, label: "O máximo de usos" }),
  })
  .superRefine((data, ctx) => {
    if (data.type === "grupo") {
      if (!data.group_id) {
        ctx.addIssue({ code: "custom", path: ["group_id"], message: "Selecione o grupo da chave." });
      } else if (!z.uuid().safeParse(data.group_id).success) {
        ctx.addIssue({ code: "custom", path: ["group_id"], message: "Grupo inválido." });
      }
      if (data.expires_value > 90) {
        ctx.addIssue({ code: "custom", path: ["expires_value"], message: "A chave de grupo pode valer no máximo 90 dias." });
      }
    } else if (data.expires_value > 168) {
      ctx.addIssue({ code: "custom", path: ["expires_value"], message: "A chave de admin pode valer no máximo 168 horas (7 dias)." });
    }
  })
  .transform((data) => ({
    ...data,
    // group_id nulo identifica chave de admin; max_uses nulo = ilimitado (grupo).
    group_id: data.type === "grupo" ? data.group_id : null,
    max_uses: data.type === "admin" ? 1 : data.max_uses,
  }));

export const roleChangeSchema = z
  .object({
    user_id: uuidField("Usuário inválido."),
    profile_type: z.enum(["user", "admin", "super_admin"], { message: "Perfil inválido." }),
    group_id: optionalText(64, "O grupo"),
  })
  .superRefine((data, ctx) => {
    if (data.profile_type === "user") {
      if (!data.group_id || !z.uuid().safeParse(data.group_id).success) {
        ctx.addIssue({ code: "custom", path: ["group_id"], message: "Selecione um grupo para o usuário." });
      }
    }
  });

const permissionCellSchema = z.object({
  create: z.boolean(),
  update: z.boolean(),
  delete: z.boolean(),
});

export const permissionsPayloadSchema = z.object({
  admin_id: uuidField("Administrador inválido."),
  permissions: z.record(z.string(), permissionCellSchema).superRefine((value, ctx) => {
    for (const key of Object.keys(value)) {
      if (!(ADMIN_MODULES as readonly string[]).includes(key)) {
        ctx.addIssue({ code: "custom", message: `Módulo desconhecido: ${key}` });
      }
    }
  }),
});

export const userIdSchema = z.object({
  user_id: uuidField("Usuário inválido."),
});

export type GroupInput = z.infer<typeof groupSchema>;

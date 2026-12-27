import { z } from "zod";
import { fullNameField } from "./auth";
import { optionalText, requiredText, uuidField } from "./common";

export const updateNameSchema = z.object({
  full_name: fullNameField,
});

export const updateAvatarSchema = z.object({
  avatar_id: uuidField("Avatar inválido."),
});

export const PROJECT_STATUSES = ["em_andamento", "concluido"] as const;
export const PROJECT_ADMIN_STATUSES = ["em_andamento", "concluido", "arquivado"] as const;

export const projectUserSchema = z.object({
  title: requiredText(3, 120, "O título"),
  description: optionalText(400, "A descrição"),
  repo_url: requiredText(10, 300, "O link do repositório"),
  status: z.enum(PROJECT_STATUSES, { message: "Status inválido." }),
});

export const projectAdminSchema = projectUserSchema.extend({
  status: z.enum(PROJECT_ADMIN_STATUSES, { message: "Status inválido." }),
});

export type ProjectUserInput = z.infer<typeof projectUserSchema>;
export type ProjectAdminInput = z.infer<typeof projectAdminSchema>;

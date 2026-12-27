import { z } from "zod";
import { parseAccessKey } from "@/lib/auth/access-key";
import { requiredText } from "./common";

export const emailField = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail muito longo.")
  .transform((value) => value.toLowerCase())
  .pipe(z.email("Informe um e-mail válido."));

export const passwordField = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres.")
  .max(72, "A senha deve ter no máximo 72 caracteres.");

/** Senha do login: não aplica trim nem regra de tamanho mínima (só obrigatória). */
export const loginPasswordField = z.string().min(1, "Informe sua senha.").max(72, "Senha muito longa.");

export const fullNameField = requiredText(2, 100, "O nome completo");

export const loginSchema = z.object({
  email: emailField,
  password: loginPasswordField,
});

const ACCEPT_TERMS_MESSAGE =
  "É necessário aceitar os Termos de Uso e a Política de Privacidade para criar a conta.";

export const signupSchema = z
  .object({
    full_name: fullNameField,
    email: emailField,
    password: passwordField,
    password_confirm: z.string().min(1, "Confirme sua senha.").max(72, "Senha muito longa."),
    access_key: z.string().trim().min(1, "Informe o código de acesso."),
    accept_terms: z
      .boolean({ message: ACCEPT_TERMS_MESSAGE })
      .refine((value) => value === true, { message: ACCEPT_TERMS_MESSAGE }),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.password_confirm) {
      ctx.addIssue({
        code: "custom",
        path: ["password_confirm"],
        message: "As senhas não coincidem.",
      });
    }
    if (!parseAccessKey(data.access_key)) {
      ctx.addIssue({
        code: "custom",
        path: ["access_key"],
        message: "Código inválido ou indisponível.",
      });
    }
  });

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    password_confirm: z.string().min(1, "Confirme sua senha.").max(72, "Senha muito longa."),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.password_confirm) {
      ctx.addIssue({
        code: "custom",
        path: ["password_confirm"],
        message: "As senhas não coincidem.",
      });
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

// Mensagens e avisos compartilhados entre páginas e componentes de autenticação.

export type AuthNoticeKind = "info" | "success" | "warn" | "error";

export interface AuthNotice {
  kind: AuthNoticeKind;
  message: string;
}

export const EMAIL_ALREADY_REGISTERED_MESSAGE =
  'E-mail já cadastrado. Entre com sua senha ou use "Esqueci minha senha".';

export const IDLE_LOGOUT_MESSAGE = "Sua sessão expirou por inatividade. Entre novamente.";

export const EMAIL_CONFIRMED_MESSAGE = "E-mail confirmado! Sua conta está ativa. Entre com sua senha.";

export const ADMIN_PENDING_APPROVAL_MESSAGE =
  "E-mail confirmado! Seu cadastro de administrador aguarda aprovação do Super Admin. Você receberá acesso ao painel após a aprovação.";

export const CONFIRMATION_ERROR_MESSAGE =
  "O link de confirmação é inválido ou expirou. Entre com sua conta ou solicite um novo cadastro.";

export const AUTH_ALERT_CLASS: Record<AuthNoticeKind, string> = {
  info: "ct-alert ct-alert-info",
  success: "ct-alert ct-alert-success",
  warn: "ct-alert ct-alert-warn",
  error: "ct-alert ct-alert-error",
};

export const AUTH_ALERT_ICON: Record<AuthNoticeKind, string> = {
  info: "bi-info-circle",
  success: "bi-check-circle",
  warn: "bi-exclamation-triangle",
  error: "bi-exclamation-octagon",
};

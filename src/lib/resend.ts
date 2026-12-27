import "server-only";

import { escapeHtml } from "@/lib/format";
import { getContactEmail, getSiteUrl } from "@/lib/env";

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

async function sendEmail(input: SendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY/EMAIL_FROM não configurados.");
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    // Nunca logar destinatário, token ou conteúdo sensível.
    console.error("[resend] falha no envio", response.status, body.slice(0, 200));
    throw new Error(`Resend respondeu ${response.status}.`);
  }
}

function emailLayout(title: string, bodyHtml: string, ctaLabel?: string, ctaUrl?: string): string {
  const siteUrl = getSiteUrl();
  const button =
    ctaLabel && ctaUrl
      ? `<p style="margin:28px 0"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#00e5ff;color:#030a14;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:10px">${escapeHtml(ctaLabel)}</a></p>`
      : "";
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#07090e;color:#f8fafc;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#00e5ff;margin:0 0 8px">Conexão TI</p>
    <h1 style="font-size:22px;line-height:1.3;margin:0 0 16px;color:#ffffff">${escapeHtml(title)}</h1>
    <div style="font-size:15px;line-height:1.65;color:#cbd5e1">${bodyHtml}</div>
    ${button}
    <p style="font-size:12px;color:#7c8aa0;margin-top:28px">Se você não solicitou este e-mail, ignore-o. Link do site: <a href="${escapeHtml(siteUrl)}" style="color:#94a3b8">${escapeHtml(siteUrl)}</a></p>
  </div>
</body></html>`;
}

export async function sendSignupConfirmationEmail(input: {
  to: string;
  fullName: string;
  confirmationUrl: string;
  kind: "user" | "admin";
  groupName?: string | null;
}): Promise<void> {
  const firstName = input.fullName.trim().split(/\s+/)[0] || input.fullName;
  const subject = "Confirme seu e-mail — Conexão TI";
  const intro =
    input.kind === "admin"
      ? `<p>Olá, ${escapeHtml(firstName)}!</p><p>Seu cadastro de administrador na Conexão TI foi recebido. Confirme seu e-mail pelo botão abaixo. Depois da confirmação, o acesso ao painel será liberado após a aprovação do Super Admin.</p>`
      : `<p>Olá, ${escapeHtml(firstName)}!</p><p>Sua conta na Conexão TI${input.groupName ? ` (grupo ${escapeHtml(input.groupName)})` : ""} foi criada. Confirme seu e-mail pelo botão abaixo para ativar sua conta e depois entre com a senha que você escolheu.</p>`;
  const html = emailLayout("Confirme seu e-mail", intro, "Confirmar e-mail", input.confirmationUrl);
  const text = `Olá, ${firstName}! Confirme seu e-mail na Conexão TI: ${input.confirmationUrl}\nSe você não solicitou, ignore este e-mail.`;
  await sendEmail({ to: input.to, subject, html, text });
}

export async function sendAdminPendingNotificationEmail(input: {
  adminName: string;
  adminEmail: string;
}): Promise<void> {
  const to = process.env.SUPER_ADMIN_NOTIFICATION_EMAIL;
  if (!to) throw new Error("SUPER_ADMIN_NOTIFICATION_EMAIL não configurado.");
  const url = `${getSiteUrl()}/admin/usuarios?status=pendente&perfil=admin`;
  const subject = "Novo administrador aguardando aprovação — Conexão TI";
  const text = `${input.adminName} (${input.adminEmail}) confirmou o e-mail e aguarda aprovação. Acesse ${url}`;
  const html = emailLayout(
    "Administrador aguardando aprovação",
    `<p><strong>${escapeHtml(input.adminName)}</strong> (${escapeHtml(input.adminEmail)}) confirmou o e-mail e está com status <strong>pendente</strong>.</p><p>Entre no painel autenticado para aprovar ou não o acesso.</p>`,
    "Abrir usuários pendentes",
    url,
  );
  await sendEmail({ to, subject, html, text });
}

function multilineHtml(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function hasResendConfig(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Aviso interno para a administração quando um membro envia suporte/feedback.
 * Best-effort: retorna false (sem lançar) quando o e-mail não está configurado.
 */
export async function sendSupportRequestNotificationEmail(input: {
  authorName: string;
  authorEmail: string;
  categoryLabel: string;
  message: string;
}): Promise<boolean> {
  const to = getContactEmail();
  if (!to || !hasResendConfig()) return false;
  const url = `${getSiteUrl()}/admin/suporte`;
  const subject = `Nova mensagem de ${input.categoryLabel.toLowerCase()} — Conexão TI`;
  const text = `${input.authorName} (${input.authorEmail}) enviou uma mensagem (${input.categoryLabel}):\n\n${input.message}\n\nAcesse o painel: ${url}`;
  const html = emailLayout(
    "Nova mensagem de suporte/feedback",
    `<p><strong>${escapeHtml(input.authorName)}</strong> (${escapeHtml(input.authorEmail)}) enviou uma mensagem na categoria <strong>${escapeHtml(input.categoryLabel)}</strong>.</p><p>${multilineHtml(input.message)}</p>`,
    "Abrir suporte no painel",
    url,
  );
  await sendEmail({ to, subject, html, text, replyTo: input.authorEmail });
  return true;
}

/**
 * Avisa o membro por e-mail quando a administração responde a uma solicitação.
 * Best-effort: retorna false quando o e-mail não está configurado.
 */
export async function sendSupportReplyEmail(input: {
  to: string;
  categoryLabel: string;
  reply: string;
}): Promise<boolean> {
  if (!input.to || !hasResendConfig()) return false;
  const url = `${getSiteUrl()}/contato`;
  const subject = "Sua solicitação foi respondida — Conexão TI";
  const text = `Sua mensagem de ${input.categoryLabel.toLowerCase()} na Conexão TI foi respondida:\n\n${input.reply}\n\nVeja os detalhes em ${url}`;
  const html = emailLayout(
    "Sua solicitação foi respondida",
    `<p>A administração da Conexão TI respondeu à sua mensagem de <strong>${escapeHtml(input.categoryLabel)}</strong>:</p><p style="padding:12px 14px;border-left:3px solid #00e5ff;background:#0e121b;border-radius:8px">${multilineHtml(input.reply)}</p>`,
    "Ver em Contato",
    url,
  );
  await sendEmail({ to: input.to, subject, html, text });
  return true;
}

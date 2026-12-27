import type { SupportCategory, SupportStatus } from "@/types/database";

/** Categorias e status de suporte/feedback compartilhados entre membro e admin. */

export interface MemberSupportMessage {
  id: string;
  category: SupportCategory;
  message: string;
  status: SupportStatus;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

export const SUPPORT_CATEGORIES: readonly SupportCategory[] = [
  "suporte",
  "feedback",
  "sugestao",
  "outro",
] as const;

export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  suporte: "Suporte",
  feedback: "Feedback",
  sugestao: "Sugestão",
  outro: "Outro",
};

export const SUPPORT_CATEGORY_DESCRIPTIONS: Record<SupportCategory, string> = {
  suporte: "Problema ou dúvida sobre a conta, acesso ou funcionamento do site.",
  feedback: "Elogio, crítica ou comentário sobre a comunidade e o site.",
  sugestao: "Ideia de melhoria, material ou funcionalidade.",
  outro: "Outros assuntos relacionados à Conexão TI.",
};

export const SUPPORT_CATEGORY_ICONS: Record<SupportCategory, string> = {
  suporte: "bi-life-preserver",
  feedback: "bi-chat-dots",
  sugestao: "bi-lightbulb",
  outro: "bi-three-dots",
};

export function isSupportCategory(value: string): value is SupportCategory {
  return (SUPPORT_CATEGORIES as readonly string[]).includes(value);
}

export function supportCategoryLabel(category: string): string {
  return isSupportCategory(category) ? SUPPORT_CATEGORY_LABELS[category] : "Outro";
}

export function supportCategoryIcon(category: string): string {
  return isSupportCategory(category) ? SUPPORT_CATEGORY_ICONS[category] : SUPPORT_CATEGORY_ICONS.outro;
}

export const SUPPORT_STATUSES: readonly SupportStatus[] = [
  "aberto",
  "em_analise",
  "respondido",
  "arquivado",
] as const;

export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = {
  aberto: "Aberto",
  em_analise: "Em análise",
  respondido: "Respondido",
  arquivado: "Arquivado",
};

export function supportStatusLabel(status: string): string {
  return status in SUPPORT_STATUS_LABELS ? SUPPORT_STATUS_LABELS[status as SupportStatus] : status;
}

export function supportStatusPillClass(status: SupportStatus): string {
  if (status === "aberto") return "pill pill-warn";
  if (status === "em_analise") return "pill pill-alt";
  if (status === "respondido") return "pill pill-success";
  return "pill";
}

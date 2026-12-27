import type { ProjectStatus } from "@/types/database";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  em_andamento: "Em andamento",
  concluido: "Concluído",
  arquivado: "Arquivado",
};

export const PROJECT_STATUS_PILL: Record<ProjectStatus, string> = {
  em_andamento: "pill pill-info",
  concluido: "pill pill-success",
  arquivado: "pill pill-danger",
};

export function projectStatusLabel(status: ProjectStatus): string {
  return PROJECT_STATUS_LABELS[status] ?? status;
}

export function projectStatusPill(status: ProjectStatus): string {
  return PROJECT_STATUS_PILL[status] ?? "pill";
}

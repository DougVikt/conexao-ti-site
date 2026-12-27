import type { ProfileType } from "@/types/database";

export const PROFILE_TYPE_LABELS: Record<ProfileType, string> = {
  user: "Usuário (aluno)",
  admin: "Administrador",
  super_admin: "Super Admin",
};

export const PROFILE_TYPE_SHORT_LABELS: Record<ProfileType, string> = {
  user: "Usuário",
  admin: "Admin",
  super_admin: "Super Admin",
};

export function profileTypeLabel(type: ProfileType, short = false): string {
  return short ? PROFILE_TYPE_SHORT_LABELS[type] : PROFILE_TYPE_LABELS[type];
}

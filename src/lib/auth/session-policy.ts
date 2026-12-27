import type { ProfileType } from "@/types/database";

export interface IdlePolicyEntry {
  /** Minutos de inatividade até expirar. `null` desliga o timeout. */
  timeoutMinutes: number | null;
  /** Segundos de aviso prévio no cliente antes de expirar. */
  warningSeconds: number;
}

/**
 * Fonte única do timeout de inatividade por perfil (seção 3.8).
 * Usado no cliente (aviso/contagem) e no servidor (proxy + requireActiveProfile).
 */
export const SESSION_IDLE_POLICY: Record<ProfileType, IdlePolicyEntry> = {
  super_admin: { timeoutMinutes: 5, warningSeconds: 60 },
  admin: { timeoutMinutes: 15, warningSeconds: 60 },
  user: { timeoutMinutes: 30, warningSeconds: 60 },
};

export function getIdlePolicy(profileType: ProfileType): IdlePolicyEntry {
  return SESSION_IDLE_POLICY[profileType];
}

export function getIdleTimeoutMs(profileType: ProfileType): number | null {
  const minutes = SESSION_IDLE_POLICY[profileType].timeoutMinutes;
  return minutes === null ? null : minutes * 60 * 1000;
}

/** true quando a inatividade já passou do limite do perfil. */
export function isIdleExpired(profileType: ProfileType, lastActivityMs: number, nowMs: number): boolean {
  const timeoutMs = getIdleTimeoutMs(profileType);
  if (timeoutMs === null) return false;
  if (!Number.isFinite(lastActivityMs)) return true;
  return nowMs - lastActivityMs > timeoutMs;
}

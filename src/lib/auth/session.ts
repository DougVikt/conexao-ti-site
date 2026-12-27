import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProfileStatus, ProfileType } from "@/types/database";
import {
  ACTIVITY_COOKIE_NAME,
  activityCookieOptions,
  expiredActivityCookieOptions,
  signActivityCookie,
  verifyActivityCookie,
} from "./activity-cookie";
import { isIdleExpired } from "./session-policy";
import { buildLoginUrl } from "./next-path";

export const DEFAULT_AVATAR_URL = "/avatares/generico.png";

export interface ActiveProfile {
  id: string;
  fullName: string;
  email: string;
  profileType: ProfileType;
  status: ProfileStatus;
  groupId: string | null;
  avatarId: string | null;
  avatarUrl: string;
  createdAt: string;
  approvedAt: string | null;
}

export type SessionErrorCode = "unauthenticated" | "inactive" | "idle";

export class SessionError extends Error {
  code: SessionErrorCode;
  constructor(code: SessionErrorCode, message?: string) {
    super(message ?? code);
    this.name = "SessionError";
    this.code = code;
  }
}

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

async function resolveAvatarUrl(supabase: ServerSupabase, avatarId: string | null): Promise<string> {
  if (!avatarId) return DEFAULT_AVATAR_URL;
  const { data: avatar } = await supabase
    .from("profile_avatars")
    .select("image_url")
    .eq("id", avatarId)
    .maybeSingle();
  return avatar?.image_url || DEFAULT_AVATAR_URL;
}

async function terminateLocalSession(supabase: ServerSupabase) {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Melhor esforço: o proxy também limpa cookies na próxima navegação.
  }
  try {
    const cookieStore = await cookies();
    cookieStore.set(ACTIVITY_COOKIE_NAME, "", expiredActivityCookieOptions());
  } catch {
    // Server Components não podem escrever cookies.
  }
}

/**
 * Verifica sessão + profile ativo + cookie de atividade assinado (seção 3.8).
 * Fail-closed: cookie ausente, inválido, de outro usuário ou expirado para o
 * perfil encerra a sessão local e lança SessionError("idle").
 * Usada por Server Actions, Route Handlers e guards de página.
 */
export async function requireActiveProfile(): Promise<ActiveProfile> {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new SessionError("unauthenticated");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_id, profile_type, group_id, status, approved_at, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.status !== "ativo") {
    await terminateLocalSession(supabase);
    throw new SessionError("inactive");
  }

  const cookieStore = await cookies();
  const rawActivity = cookieStore.get(ACTIVITY_COOKIE_NAME)?.value;
  const activity = await verifyActivityCookie(rawActivity);
  if (
    !activity ||
    activity.userId !== user.id ||
    isIdleExpired(profile.profile_type, activity.timestampMs, Date.now())
  ) {
    await terminateLocalSession(supabase);
    throw new SessionError("idle");
  }

  const avatarUrl = await resolveAvatarUrl(supabase, profile.avatar_id);

  return {
    id: profile.id,
    fullName: profile.full_name,
    email: user.email ?? "",
    profileType: profile.profile_type,
    status: profile.status,
    groupId: profile.group_id,
    avatarId: profile.avatar_id,
    avatarUrl,
    createdAt: profile.created_at,
    approvedAt: profile.approved_at,
  };
}

/**
 * Variante opcional para páginas públicas (ex.: /contato): retorna o profile
 * ativo apenas quando há sessão + cookie de atividade válido e dentro do
 * limite de inatividade. Não redireciona, não encerra sessão e não escreve
 * cookies; qualquer falha vira null (visitante anônimo).
 */
export async function getOptionalActiveProfile(): Promise<ActiveProfile | null> {
  try {
    const cookieStore = await cookies();
    // Visitante anônimo: evita ida à rede no Supabase Auth em páginas públicas.
    const hasAuthCookie = cookieStore
      .getAll()
      .some((cookie) => cookie.name.startsWith("sb-") && cookie.value.length > 0);
    if (!hasAuthCookie) return null;

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_id, profile_type, group_id, status, approved_at, created_at")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile || profile.status !== "ativo") return null;

    const activity = await verifyActivityCookie(cookieStore.get(ACTIVITY_COOKIE_NAME)?.value);
    if (
      !activity ||
      activity.userId !== user.id ||
      isIdleExpired(profile.profile_type, activity.timestampMs, Date.now())
    ) {
      return null;
    }

    const avatarUrl = await resolveAvatarUrl(supabase, profile.avatar_id);
    return {
      id: profile.id,
      fullName: profile.full_name,
      email: user.email ?? "",
      profileType: profile.profile_type,
      status: profile.status,
      groupId: profile.group_id,
      avatarId: profile.avatar_id,
      avatarUrl,
      createdAt: profile.created_at,
      approvedAt: profile.approved_at,
    };
  } catch {
    return null;
  }
}

/** Guard de página: redireciona para o login (motivo=inatividade quando expirou). */
export async function requireActiveProfileOrRedirect(nextPath?: string): Promise<ActiveProfile> {
  try {
    return await requireActiveProfile();
  } catch (error) {
    if (error instanceof SessionError) {
      redirect(
        buildLoginUrl({
          motivo: error.code === "idle" ? "inatividade" : null,
          next: nextPath ?? null,
        }),
      );
    }
    throw error;
  }
}

/** Grava ct_last_activity imediatamente (login, confirmação, redefinição). */
export async function issueActivityCookie(userId: string, timestampMs: number = Date.now()): Promise<void> {
  const token = await signActivityCookie(userId, timestampMs);
  const cookieStore = await cookies();
  cookieStore.set(ACTIVITY_COOKIE_NAME, token, activityCookieOptions());
}

/** Remove o cookie de atividade (logout manual). */
export async function clearActivityCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.set(ACTIVITY_COOKIE_NAME, "", expiredActivityCookieOptions());
  } catch {
    // Server Component: sem escrita de cookie.
  }
}

/** Encerra a sessão local + limpa cookie de atividade (logout/expiração). */
export async function signOutLocally(supabase?: ServerSupabase): Promise<void> {
  const client = supabase ?? (await createClient());
  await terminateLocalSession(client);
}

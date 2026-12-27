import "server-only";

import { toSaoPauloDateString } from "@/lib/format";
import { normalizeCalendarType, type CalendarEventLike } from "@/lib/calendar-types";
import { createClient } from "@/lib/supabase/server";
import type { MemberSupportMessage } from "@/lib/support";
import type { ProjectStatus } from "@/types/database";

/* ----------------------------- Avisos ------------------------------------- */

export interface NoticeForMember {
  id: string;
  title: string;
  content: string;
  created_at: string;
  expires_at: string;
  read: boolean;
}

/** Avisos ativos (não expirados) com o estado de leitura do usuário. */
export async function getActiveNotices(profileId: string): Promise<NoticeForMember[]> {
  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();
    const [{ data: notices }, { data: reads }] = await Promise.all([
      supabase
        .from("notices")
        .select("id, title, content, created_at, expires_at")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false }),
      supabase.from("notice_reads").select("notice_id").eq("profile_id", profileId),
    ]);
    const readIds = new Set((reads ?? []).map((row) => row.notice_id));
    return (notices ?? []).map((notice) => ({
      ...notice,
      read: readIds.has(notice.id),
    }));
  } catch {
    return [];
  }
}

export async function getLatestActiveNotice(profileId: string): Promise<NoticeForMember | null> {
  const notices = await getActiveNotices(profileId);
  return notices[0] ?? null;
}

/* ----------------------------- Projetos ----------------------------------- */

export interface MemberProject {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  repo_url: string;
  github_repo_id: number;
  status: ProjectStatus;
  created_at: string;
}

const MAX_USER_PROJECTS = 5;
export { MAX_USER_PROJECTS };

export async function getOwnProjects(profileId: string): Promise<MemberProject[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("id, title, slug, description, repo_url, github_repo_id, status, created_at")
      .eq("author_id", profileId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    return data ?? [];
  } catch {
    return [];
  }
}

/* ----------------------------- Calendário --------------------------------- */

interface CalendarEventRow {
  id: string;
  title: string;
  event_type: string | null;
  event_date: string;
  start_time: string | null;
  subject: string | null;
  location: string | null;
  description: string | null;
}

function mapCalendarEvent(row: CalendarEventRow): CalendarEventLike {
  return {
    id: row.id,
    title: row.title,
    eventType: normalizeCalendarType(row.event_type),
    date: row.event_date,
    startTime: row.start_time ? row.start_time.slice(0, 5) : null,
    subject: row.subject,
    location: row.location,
    description: row.description,
    source: "global",
  };
}

const CALENDAR_COLUMNS = "id, title, event_type, event_date, start_time, subject, location, description";

/** Eventos globais a partir de hoje (data de São Paulo), ordenados por data/hora. */
export async function getUpcomingGlobalEvents(limit = 40): Promise<CalendarEventLike[]> {
  try {
    const supabase = await createClient();
    const today = toSaoPauloDateString();
    const { data } = await supabase
      .from("calendar_events")
      .select(CALENDAR_COLUMNS)
      .gte("event_date", today)
      .order("event_date", { ascending: true })
      .order("start_time", { ascending: true, nullsFirst: true })
      .limit(limit);
    return (data ?? []).map(mapCalendarEvent);
  } catch {
    return [];
  }
}

/** Todos os eventos globais (para a visão de calendário). */
export async function getAllGlobalEvents(limit = 500): Promise<CalendarEventLike[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("calendar_events")
      .select(CALENDAR_COLUMNS)
      .order("event_date", { ascending: true })
      .order("start_time", { ascending: true, nullsFirst: true })
      .limit(limit);
    return (data ?? []).map(mapCalendarEvent);
  } catch {
    return [];
  }
}

/* ----------------------------- Perfil / configurações --------------------- */

export interface ProfileAvatarOption {
  id: string;
  slug: string;
  image_url: string;
  display_order: number;
  is_default: boolean;
}

export async function getProfileAvatars(): Promise<ProfileAvatarOption[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profile_avatars")
      .select("id, slug, image_url, display_order, is_default")
      .eq("is_active", true)
      .order("is_default", { ascending: false })
      .order("display_order", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getGroupName(groupId: string | null): Promise<string | null> {
  if (!groupId) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("groups").select("name").eq("id", groupId).maybeSingle();
    return data?.name ?? null;
  } catch {
    return null;
  }
}

/* ----------------------------- Suporte e feedback ------------------------- */

/** Últimas solicitações de suporte/feedback do próprio membro (RLS filtra por profile_id). */
export async function getOwnSupportMessages(profileId: string): Promise<MemberSupportMessage[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("support_messages")
      .select("id, category, message, status, reply, replied_at, created_at, updated_at")
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false })
      .limit(20);
    return (data ?? []) as MemberSupportMessage[];
  } catch {
    return [];
  }
}

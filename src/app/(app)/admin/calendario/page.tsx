import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { CalendarManager, type AdminCalendarEventRow } from "@/components/admin/calendar-manager";
import { canPerform } from "@/lib/auth/permissions";
import { requireAdminModule } from "@/lib/auth/permissions-server";
import { toSaoPauloDateString } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";
import type { CalendarEventType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { ...PRIVATE_METADATA, title: "Calendário — Admin Conexão TI" };

export default async function AdminCalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const ctx = await requireAdminModule("calendar", "/admin/calendario");
  const params = await searchParams;
  const novo = Array.isArray(params.novo) ? params.novo[0] : params.novo;

  const { data } = await ctx.supabase
    .from("calendar_events")
    .select("id, title, event_type, event_date, start_time, subject, location, description")
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true, nullsFirst: true });

  const events: AdminCalendarEventRow[] = (data ?? []).map((row) => ({
    ...row,
    event_type: row.event_type as CalendarEventType,
  }));

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Geral"
        title="Calendário global"
        description="Gerencie os eventos globais (provas, trabalhos, eventos, atividades e matérias). A visão pessoal com prazos em localStorage fica em /inicio/calendario."
        actions={
          <a href="/inicio/calendario" className="btn-ghost btn-sm">
            <i className="bi bi-calendar-week" aria-hidden="true" /> Ver meu calendário
          </a>
        }
      />
      <CalendarManager
        events={events}
        today={toSaoPauloDateString()}
        canCreate={canPerform(ctx.profile.profileType, ctx.permissions, "calendar", "create")}
        canUpdate={canPerform(ctx.profile.profileType, ctx.permissions, "calendar", "update")}
        canDelete={canPerform(ctx.profile.profileType, ctx.permissions, "calendar", "delete")}
        initialCreateOpen={novo === "1"}
      />
    </div>
  );
}

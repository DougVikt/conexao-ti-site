import type { Metadata } from "next";
import { CalendarClient } from "@/components/member/calendar-client";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import { getAllGlobalEvents } from "@/lib/data/member";
import { toSaoPauloDateString } from "@/lib/format";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
  title: "Calendário — Conexão TI",
};

export default async function CalendarioPage() {
  await requireActiveProfileOrRedirect("/inicio/calendario");
  const globalEvents = await getAllGlobalEvents();
  const today = toSaoPauloDateString();

  return <CalendarClient globalEvents={globalEvents} today={today} />;
}

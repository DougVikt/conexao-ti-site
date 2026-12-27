import { redirect } from "next/navigation";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Guard da área administrativa: exige sessão ativa + perfil admin/super_admin.
 * Não renderiza topbar/sidebar (o shell único fica em (app)/layout.tsx).
 * A permissão de cada módulo é validada na página e em cada Server Action.
 */
export default async function AdminGuardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireActiveProfileOrRedirect();
  if (profile.profileType === "user") redirect("/inicio");
  return <>{children}</>;
}

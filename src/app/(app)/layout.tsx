import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-shell";
import { buildAdminNav, buildMemberNav, type NavBadges } from "@/components/app-shell/nav-config";
import { UserIdentity } from "@/components/app-shell/user-identity";
import { IdleSessionGuard } from "@/components/auth/idle-session-guard";
import { canAccessModule, emptyPermissions } from "@/lib/auth/permissions";
import { loadAdminPermissions } from "@/lib/auth/permissions-server";
import { getIdlePolicy } from "@/lib/auth/session-policy";
import { requireActiveProfileOrRedirect } from "@/lib/auth/session";
import {
  getOpenForumReportsCount,
  getUnreadForumNotificationsCount,
} from "@/lib/data/forum";
import {
  getPendingAdminsCount,
  getPendingQuestionsCount,
  getPendingSupportCount,
  getUnreadNoticesCount,
} from "@/lib/data/shell";
import { PRIVATE_METADATA } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...PRIVATE_METADATA,
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireActiveProfileOrRedirect();
  const isAdmin = profile.profileType === "admin" || profile.profileType === "super_admin";
  const isSuperAdmin = profile.profileType === "super_admin";
  const permissions =
    profile.profileType === "admin"
      ? await loadAdminPermissions(profile.id, profile.profileType)
      : emptyPermissions();

  const canSeePendingQuestions =
    isAdmin && canAccessModule(profile.profileType, permissions, "questions");
  const canManageSupport = isAdmin && canAccessModule(profile.profileType, permissions, "support");
  const canManageForum = isAdmin && canAccessModule(profile.profileType, permissions, "forum");

  const [unreadNotices, pendingQuestions, pendingSupport, pendingAdmins, unreadForumNotifications, openForumReports] =
    await Promise.all([
      getUnreadNoticesCount(profile.id),
      canSeePendingQuestions ? getPendingQuestionsCount() : Promise.resolve(0),
      canManageSupport ? getPendingSupportCount() : Promise.resolve(0),
      isSuperAdmin ? getPendingAdminsCount() : Promise.resolve(0),
      getUnreadForumNotificationsCount(profile.id),
      canManageForum ? getOpenForumReportsCount() : Promise.resolve(0),
    ]);

  const badges: NavBadges = {
    unreadNotices,
    pendingQuestions,
    pendingSupport,
    pendingAdmins,
    unreadForumNotifications,
    openForumReports,
  };
  const memberNav = buildMemberNav({
    isAdmin,
    badges,
    supportHref: canManageSupport ? "/admin/suporte" : "/contato",
  });
  const adminNav = isAdmin ? buildAdminNav({ profileType: profile.profileType, permissions, badges }) : [];
  const policy = getIdlePolicy(profile.profileType);

  return (
    <>
      <IdleSessionGuard timeoutMinutes={policy.timeoutMinutes} warningSeconds={policy.warningSeconds} />
      <AppShell
        identity={<UserIdentity fullName={profile.fullName} avatarUrl={profile.avatarUrl} />}
        memberNav={memberNav}
        adminNav={adminNav}
        unreadNotices={unreadNotices}
      >
        {children}
      </AppShell>
    </>
  );
}

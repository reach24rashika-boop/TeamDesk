import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { TeamManagement } from "@/components/team/TeamManagement";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Team settings" };

export default async function TeamSettingsPage() {
  const context = await getWorkspaceContext();
  if (!context) redirect("/workspaces");
  const canManage = context.membership.role === "owner" || context.membership.role === "admin";
  const members = await prisma.member.findMany({ where: { organizationId: context.organizationId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: { user: { select: { name: true, email: true } } } });
  const invitations = canManage ? await prisma.invitation.findMany({ where: { organizationId: context.organizationId, status: "pending", expiresAt: { gt: new Date() } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { id: true, email: true, role: true, expiresAt: true, status: true } }) : [];
  const activity = await prisma.teamActivity.findMany({ where: { organizationId: context.organizationId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20, include: { actor: { select: { name: true } }, targetUser: { select: { name: true, email: true } } } });

  return <main className="min-h-screen bg-slate-50 px-5 py-10"><section className="mx-auto w-full max-w-5xl">
    <AppHeader active="team" userName={context.session.user.name} workspaceName={context.membership.organization.name} role={context.membership.role} />
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><Link href="/dashboard" className="text-sm font-medium text-blue-800">← {context.membership.organization.name}</Link><div className="mt-4"><h1 className="text-3xl font-bold tracking-tight text-slate-900">Team settings</h1><p className="mt-1 text-sm text-slate-600">Manage workspace members and access.</p></div><div className="mt-6"><TeamManagement organizationId={context.organizationId} members={members} invitations={invitations} canManage={canManage} currentUserId={context.session.user.id} /></div>
      <section className="mt-8 border-t border-slate-200 pt-6"><h2 className="text-lg font-bold text-slate-900">Recent team activity</h2>{activity.length ? <ol className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">{activity.map((event) => <li key={event.id} className="p-4"><p className="text-sm text-slate-800"><span className="font-semibold">{event.actor.name}</span> {event.summary.toLowerCase()}{event.targetUser ? ` · ${event.targetUser.name}` : ""}</p><time className="mt-1 block text-xs text-slate-500">{event.createdAt.toLocaleString("en-US", { timeZone: "UTC" })} UTC</time></li>)}</ol> : <p className="mt-2 text-sm text-slate-600">No team changes have been recorded yet.</p>}</section>
    </div>
  </section></main>;
}

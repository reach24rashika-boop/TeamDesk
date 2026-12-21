import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Workspace dashboard" };

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  if (!session.session.activeOrganizationId) redirect("/workspaces");

  // Never trust activeOrganizationId by itself: confirm current membership on the server.
  const membership = await prisma.member.findUnique({
    where: {
      organizationId_userId: {
        organizationId: session.session.activeOrganizationId,
        userId: session.user.id,
      },
    },
    include: { organization: true },
  });
  if (!membership) redirect("/workspaces");
  const customerCount = await prisma.customer.count({ where: { organizationId: membership.organizationId, archivedAt: null } });
  const openTicketCount = await prisma.ticket.count({ where: { organizationId: membership.organizationId, status: { notIn: ["RESOLVED", "CLOSED"] } } });

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <section className="mx-auto w-full max-w-4xl">
        <AppHeader active="overview" userName={session.user.name} workspaceName={membership.organization.name} role={membership.role} />
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <p className="text-sm font-medium text-blue-700">{membership.organization.slug}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{membership.organization.name}</h1>
          <p className="mt-3 text-slate-600">Welcome, {session.user.name}. Your workspace access is active.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your role</p><p className="mt-2 font-semibold capitalize text-slate-900">{membership.role}</p></div>
            <a href="/workspaces" className="rounded-xl border border-slate-200 p-4 hover:border-blue-300 hover:bg-blue-50/50"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workspace</p><p className="mt-2 font-semibold text-blue-800">Switch workspace →</p></a>
          </div>
          <a href="/settings/team" className="mt-5 block rounded-xl border border-slate-200 p-4 hover:border-blue-300 hover:bg-blue-50/50"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Team settings</p><p className="mt-2 font-semibold text-blue-800">View members and manage access →</p></a>
          <a href="/customers" className="mt-7 block rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:bg-blue-50/50"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer directory</p><p className="mt-2 text-2xl font-bold text-slate-900">{customerCount}</p><p className="mt-1 text-sm text-blue-800">View and manage customers →</p></a>
          <a href="/tickets" className="mt-5 block rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:bg-blue-50/50"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Open support tickets</p><p className="mt-2 text-2xl font-bold text-slate-900">{openTicketCount}</p><p className="mt-1 text-sm text-blue-800">View and manage tickets →</p></a>
        </div>
      </section>
    </main>
  );
}

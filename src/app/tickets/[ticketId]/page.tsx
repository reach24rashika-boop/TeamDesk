import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { TicketDetail } from "@/components/tickets/TicketDetail";
import { canCommentOnTicket, canUpdateTicket } from "@/lib/ticket-permissions";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Ticket details" };
type Props = { params: Promise<{ ticketId: string }> };

export default async function TicketPage({ params }: Props) {
  const context = await getWorkspaceContext();
  if (!context) redirect("/workspaces");
  const { ticketId } = await params;
  const ticket = await prisma.ticket.findFirst({ where: { id: ticketId, organizationId: context.organizationId }, include: {
      customer: { select: { id: true, name: true, company: true, email: true } },
      creator: { select: { id: true, name: true } },
      assignee: { select: { user: { select: { id: true, name: true } } } },
      comments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: { author: { select: { id: true, name: true } } } },
      activities: { orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: { actor: { select: { id: true, name: true } } } },
    } });
  if (!ticket) notFound();
  const members = await prisma.member.findMany({ where: { organizationId: context.organizationId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { userId: true, user: { select: { name: true } } } });

  return <main className="min-h-screen bg-slate-50 px-5 py-10"><section className="mx-auto w-full max-w-4xl">
    <AppHeader active="tickets" userName={context.session.user.name} workspaceName={context.membership.organization.name} role={context.membership.role} />
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <Link href="/tickets" className="text-sm font-medium text-blue-800">← Tickets</Link>
      <div className="mt-4"><p className="text-sm font-semibold text-blue-800">TD-{String(ticket.number).padStart(4, "0")} · {ticket.customer.name}</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{ticket.title}</h1><p className="mt-2 text-sm text-slate-600">Created by {ticket.creator.name} · {ticket.assignee ? `Assigned to ${ticket.assignee.user.name}` : "Unassigned"}</p>{ticket.resolvedAt ? <p className="mt-1 text-xs text-slate-500">Resolved {formatDateTime(ticket.resolvedAt)}</p> : null}</div>
      <div className="mt-6"><TicketDetail key={ticket.version} ticket={ticket} members={members} canEdit={canUpdateTicket(context.membership.role)} canComment={canCommentOnTicket(context.membership.role)} /></div>
    </div>
  </section></main>;
}

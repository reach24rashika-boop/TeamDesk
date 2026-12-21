import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { TicketDirectory } from "@/components/tickets/TicketDirectory";
import { canCreateTicket } from "@/lib/ticket-permissions";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { ticketPageSize, ticketSearchSchema } from "@/lib/validation/ticket";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Tickets" };
type Props = { searchParams: Promise<{ q?: string; status?: string; priority?: string; page?: string }> };

export default async function TicketsPage({ searchParams }: Props) {
  const context = await getWorkspaceContext();
  if (!context) redirect("/workspaces");
  const params = await searchParams;
  const parsed = ticketSearchSchema.safeParse({ q: params.q ?? "", status: params.status || undefined, priority: params.priority || undefined, page: params.page ?? "1" });
  const filters = parsed.success ? parsed.data : { q: "", status: undefined, priority: undefined, page: 1 };
  const where = {
    organizationId: context.organizationId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
    ...(filters.q ? { OR: [
      { title: { contains: filters.q, mode: "insensitive" as const } },
      { customer: { name: { contains: filters.q, mode: "insensitive" as const } } },
    ] } : {}),
  };
  const total = await prisma.ticket.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ticketPageSize));
  const page = Math.min(filters.page, totalPages);
  const tickets = await prisma.ticket.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (page - 1) * ticketPageSize, take: ticketPageSize, include: { customer: { select: { id: true, name: true, company: true } }, assignee: { select: { user: { select: { name: true } } } } } });
  const customers = await prisma.customer.findMany({ where: { organizationId: context.organizationId, archivedAt: null }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, company: true } });
  const members = await prisma.member.findMany({ where: { organizationId: context.organizationId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { userId: true, user: { select: { name: true } } } });
  const query = (nextPage: number) => new URLSearchParams({ ...(filters.q ? { q: filters.q } : {}), ...(filters.status ? { status: filters.status } : {}), ...(filters.priority ? { priority: filters.priority } : {}), page: String(nextPage) }).toString();

  return <main className="min-h-screen bg-slate-50 px-5 py-10"><section className="mx-auto w-full max-w-5xl">
    <AppHeader active="tickets" userName={context.session.user.name} workspaceName={context.membership.organization.name} role={context.membership.role} />
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <Link href="/dashboard" className="text-sm font-medium text-blue-800">← {context.membership.organization.name}</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight text-slate-900">Tickets</h1><p className="mt-1 text-sm text-slate-600">{total} matching {total === 1 ? "ticket" : "tickets"} in this workspace.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">{context.membership.role}</span></div>
      <form action="/tickets" className="mt-6 grid gap-2 sm:grid-cols-[1fr_170px_150px_auto]"><label htmlFor="ticket-search" className="sr-only">Search tickets</label><input id="ticket-search" name="q" defaultValue={filters.q} placeholder="Search ticket or customer" maxLength={100} className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5" /><label htmlFor="ticket-status" className="sr-only">Filter by status</label><select id="ticket-status" name="status" defaultValue={filters.status ?? ""} className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">All statuses</option>{["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"].map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select><label htmlFor="ticket-priority" className="sr-only">Filter by priority</label><select id="ticket-priority" name="priority" defaultValue={filters.priority ?? ""} className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">All priorities</option>{["LOW", "NORMAL", "HIGH", "URGENT"].map((priority) => <option key={priority}>{priority}</option>)}</select><button className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Filter</button></form>
      <div className="mt-6"><TicketDirectory tickets={tickets} customers={customers} members={members} canCreate={canCreateTicket(context.membership.role)} /></div>
      {totalPages > 1 ? <nav aria-label="Ticket pages" className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-sm"><span className="text-slate-500">Page {page} of {totalPages}</span><div className="flex gap-2">{page > 1 ? <Link href={`/tickets?${query(page - 1)}`} className="rounded-lg border border-slate-300 px-3 py-1.5">Previous</Link> : null}{page < totalPages ? <Link href={`/tickets?${query(page + 1)}`} className="rounded-lg border border-slate-300 px-3 py-1.5">Next</Link> : null}</div></nav> : null}
    </div>
  </section></main>;
}

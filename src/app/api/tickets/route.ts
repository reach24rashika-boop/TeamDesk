import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { canCreateTicket } from "@/lib/ticket-permissions";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { prisma } from "@/lib/prisma";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { ticketCreateSchema, ticketPageSize, ticketSearchSchema } from "@/lib/validation/ticket";

export async function GET(request: Request) {
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  const url = new URL(request.url);
  const parsed = ticketSearchSchema.safeParse({ q: url.searchParams.get("q") ?? "", status: url.searchParams.get("status") ?? undefined, priority: url.searchParams.get("priority") ?? undefined, page: url.searchParams.get("page") ?? "1" });
  if (!parsed.success) return NextResponse.json({ error: "Invalid ticket filters or page." }, { status: 400, headers: privateNoStoreHeaders });
  const { q, status, priority, page } = parsed.data;
  const where: Prisma.TicketWhereInput = {
    organizationId: context.organizationId,
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(q ? { OR: [
      { title: { contains: q, mode: "insensitive" } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
    ] } : {}),
  };
  const total = await prisma.ticket.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ticketPageSize));
  const effectivePage = Math.min(page, totalPages);
  const tickets = await prisma.ticket.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (effectivePage - 1) * ticketPageSize, take: ticketPageSize, include: { customer: { select: { id: true, name: true, company: true } }, assignee: { select: { user: { select: { id: true, name: true } } } } } });
  return NextResponse.json({ tickets, total, page: effectivePage, pageSize: ticketPageSize, totalPages }, { headers: privateNoStoreHeaders });
}

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  if (!canCreateTicket(context.membership.role)) return NextResponse.json({ error: "You do not have permission to create tickets." }, { status: 403, headers: privateNoStoreHeaders });
  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = ticketCreateSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid ticket details." }, { status: 400, headers: privateNoStoreHeaders });

  const ticket = await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findFirst({ where: { id: parsed.data.customerId, organizationId: context.organizationId, archivedAt: null }, select: { id: true } });
    if (!customer) return null;
    if (parsed.data.assigneeId) {
      const assignee = await tx.member.findUnique({ where: { organizationId_userId: { organizationId: context.organizationId, userId: parsed.data.assigneeId } }, select: { userId: true } });
      if (!assignee) return null;
    }
    const organization = await tx.organization.update({ where: { id: context.organizationId }, data: { ticketCounter: { increment: 1 } }, select: { ticketCounter: true } });
    const created = await tx.ticket.create({ data: { organizationId: context.organizationId, number: organization.ticketCounter, customerId: customer.id, creatorId: context.session.user.id, assigneeId: parsed.data.assigneeId ?? null, title: parsed.data.title, description: parsed.data.description, priority: parsed.data.priority }, include: { customer: { select: { id: true, name: true, company: true } } } });
    await tx.ticketActivity.create({ data: { organizationId: context.organizationId, ticketId: created.id, actorId: context.session.user.id, action: "ticket_created", summary: "Ticket created" } });
    return created;
  });
  if (!ticket) return NextResponse.json({ error: "Customer or assignee was not found in this workspace." }, { status: 404, headers: privateNoStoreHeaders });
  return NextResponse.json({ ticket }, { status: 201, headers: privateNoStoreHeaders });
}

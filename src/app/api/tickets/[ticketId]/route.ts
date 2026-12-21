import { NextResponse } from "next/server";
import { canAssignTicket, canResolveTicket, canUpdateTicket } from "@/lib/ticket-permissions";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { prisma } from "@/lib/prisma";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { canTransitionTicket, ticketUpdateSchema } from "@/lib/validation/ticket";

type RouteContext = { params: Promise<{ ticketId: string }> };

const ticketInclude = {
  customer: { select: { id: true, name: true, company: true, email: true } },
  creator: { select: { id: true, name: true } },
  assignee: { select: { user: { select: { id: true, name: true } } } },
  comments: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }], include: { author: { select: { id: true, name: true } } } },
  activities: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }], include: { actor: { select: { id: true, name: true } } } },
};

export async function GET(_request: Request, { params }: RouteContext) {
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  const { ticketId } = await params;
  const ticket = await prisma.ticket.findFirst({ where: { id: ticketId, organizationId: context.organizationId }, include: ticketInclude });
  if (!ticket) return NextResponse.json({ error: "Ticket not found." }, { status: 404, headers: privateNoStoreHeaders });
  return NextResponse.json({ ticket }, { headers: privateNoStoreHeaders });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  if (!canUpdateTicket(context.membership.role)) return NextResponse.json({ error: "You do not have permission to update tickets." }, { status: 403, headers: privateNoStoreHeaders });
  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = ticketUpdateSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid ticket update." }, { status: 400, headers: privateNoStoreHeaders });
  const { ticketId } = await params;
  const current = await prisma.ticket.findFirst({ where: { id: ticketId, organizationId: context.organizationId } });
  if (!current) return NextResponse.json({ error: "Ticket not found." }, { status: 404, headers: privateNoStoreHeaders });
  if (current.version !== parsed.data.version) return NextResponse.json({ error: "This ticket changed since it was opened. Refresh and try again." }, { status: 409, headers: privateNoStoreHeaders });
  if (parsed.data.status && !canTransitionTicket(current.status, parsed.data.status)) return NextResponse.json({ error: `The ticket cannot move from ${current.status} to ${parsed.data.status}.` }, { status: 409, headers: privateNoStoreHeaders });
  if (parsed.data.status && ["RESOLVED", "CLOSED"].includes(parsed.data.status) && !canResolveTicket(context.membership.role)) return NextResponse.json({ error: "You do not have permission to resolve tickets." }, { status: 403, headers: privateNoStoreHeaders });
  if (parsed.data.assigneeId !== undefined) {
    if (!canAssignTicket(context.membership.role)) return NextResponse.json({ error: "You do not have permission to assign tickets." }, { status: 403, headers: privateNoStoreHeaders });
    if (parsed.data.assigneeId) {
      const assignee = await prisma.member.findUnique({ where: { organizationId_userId: { organizationId: context.organizationId, userId: parsed.data.assigneeId } }, select: { userId: true } });
      if (!assignee) return NextResponse.json({ error: "Assignee is not a member of this workspace." }, { status: 400, headers: privateNoStoreHeaders });
    }
  }

  const { version, ...changes } = parsed.data;
  const now = new Date();
  const data = {
    ...changes,
    ...(changes.status === "RESOLVED" && current.status !== "RESOLVED" ? { resolvedAt: now } : {}),
    ...(changes.status === "OPEN" && ["RESOLVED", "CLOSED"].includes(current.status) ? { resolvedAt: null } : {}),
    version: { increment: 1 },
  };
  const activity: { action: string; summary: string }[] = [];
  if (changes.status && changes.status !== current.status) activity.push({ action: "status_changed", summary: `Status changed from ${current.status} to ${changes.status}` });
  if (changes.priority && changes.priority !== current.priority) activity.push({ action: "priority_changed", summary: `Priority changed from ${current.priority} to ${changes.priority}` });
  if (changes.assigneeId !== undefined && changes.assigneeId !== current.assigneeId) activity.push({ action: "assignee_changed", summary: changes.assigneeId ? "Ticket assigned to a team member" : "Ticket unassigned" });
  if ((changes.title !== undefined && changes.title !== current.title) || (changes.description !== undefined && changes.description !== current.description)) activity.push({ action: "content_updated", summary: "Ticket details updated" });

  const result = await prisma.$transaction(async (tx) => {
    const updatedCount = await tx.ticket.updateMany({ where: { id: ticketId, organizationId: context.organizationId, version }, data });
    if (!updatedCount.count) return null;
    if (activity.length) await tx.ticketActivity.createMany({ data: activity.map((event) => ({ ...event, organizationId: context.organizationId, ticketId, actorId: context.session.user.id })) });
    return tx.ticket.findFirst({ where: { id: ticketId, organizationId: context.organizationId }, include: ticketInclude });
  });
  if (!result) return NextResponse.json({ error: "This ticket changed since it was opened. Refresh and try again." }, { status: 409, headers: privateNoStoreHeaders });
  return NextResponse.json({ ticket: result }, { headers: privateNoStoreHeaders });
}

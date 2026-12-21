import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { prisma } from "@/lib/prisma";
import { canManageTeam, canRemoveMember } from "@/lib/team-permissions";
import { getWorkspaceContext } from "@/lib/workspace-context";

type RouteContext = { params: Promise<{ userId: string }> };
const roleSchema = z.object({ role: z.enum(["admin", "agent", "viewer"]) });

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  if (!canManageTeam(context.membership.role)) return NextResponse.json({ error: "Only workspace owners and admins can change roles." }, { status: 403, headers: privateNoStoreHeaders });
  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = roleSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: "Choose admin, agent, or viewer." }, { status: 400, headers: privateNoStoreHeaders });
  const { userId } = await params;
  if (userId === context.session.user.id) return NextResponse.json({ error: "You cannot change your own role here." }, { status: 403, headers: privateNoStoreHeaders });
  const member = await prisma.member.findUnique({ where: { organizationId_userId: { organizationId: context.organizationId, userId } } });
  if (!member) return NextResponse.json({ error: "Member not found." }, { status: 404, headers: privateNoStoreHeaders });
  if (member.role === "owner") return NextResponse.json({ error: "Workspace ownership cannot be changed here." }, { status: 403, headers: privateNoStoreHeaders });

  try {
    await auth.api.updateMemberRole({ headers: await headers(), body: { organizationId: context.organizationId, memberId: member.id, role: parsed.data.role } });
    return NextResponse.json({ updated: true }, { headers: privateNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "Could not update this member role." }, { status: 403, headers: privateNoStoreHeaders });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  const { userId } = await params;
  const target = await prisma.member.findUnique({ where: { organizationId_userId: { organizationId: context.organizationId, userId } } });
  if (!target) return NextResponse.json({ error: "Member not found." }, { status: 404, headers: privateNoStoreHeaders });
  if (!canRemoveMember(context.session.user.id, userId, context.membership.role, target.role)) return NextResponse.json({ error: "You cannot remove this member." }, { status: 403, headers: privateNoStoreHeaders });

  await prisma.$transaction(async (tx) => {
    const assignedTickets = await tx.ticket.findMany({ where: { organizationId: context.organizationId, assigneeId: userId }, select: { id: true } });
    if (assignedTickets.length) {
      await tx.ticket.updateMany({ where: { organizationId: context.organizationId, assigneeId: userId }, data: { assigneeId: null, version: { increment: 1 } } });
      await tx.ticketActivity.createMany({ data: assignedTickets.map(({ id }) => ({ organizationId: context.organizationId, ticketId: id, actorId: context.session.user.id, action: "assignee_removed", summary: "Ticket unassigned after team access was removed" })) });
    }
    await tx.invitation.updateMany({ where: { organizationId: context.organizationId, inviterId: userId, status: "pending" }, data: { status: "canceled" } });
    await tx.member.delete({ where: { organizationId_userId: { organizationId: context.organizationId, userId } } });
    await tx.teamActivity.create({ data: { organizationId: context.organizationId, actorId: context.session.user.id, targetUserId: userId, action: "member_removed", summary: "Team member access removed" } });
  });
  return NextResponse.json({ removed: true }, { headers: privateNoStoreHeaders });
}

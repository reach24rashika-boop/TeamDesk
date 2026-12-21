import { NextResponse } from "next/server";
import { canCommentOnTicket } from "@/lib/ticket-permissions";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { prisma } from "@/lib/prisma";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { ticketCommentSchema } from "@/lib/validation/ticket";

type RouteContext = { params: Promise<{ ticketId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401, headers: privateNoStoreHeaders });
  if (!canCommentOnTicket(context.membership.role)) return NextResponse.json({ error: "You do not have permission to comment on tickets." }, { status: 403, headers: privateNoStoreHeaders });
  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = ticketCommentSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid comment." }, { status: 400, headers: privateNoStoreHeaders });
  const { ticketId } = await params;

  const comment = await prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.findFirst({ where: { id: ticketId, organizationId: context.organizationId }, select: { id: true } });
    if (!ticket) return null;
    const created = await tx.ticketComment.create({ data: { organizationId: context.organizationId, ticketId, authorId: context.session.user.id, body: parsed.data.body }, include: { author: { select: { id: true, name: true } } } });
    await tx.ticketActivity.create({ data: { organizationId: context.organizationId, ticketId, actorId: context.session.user.id, action: "comment_added", summary: "Comment added" } });
    await tx.ticket.updateMany({ where: { id: ticketId, organizationId: context.organizationId }, data: { version: { increment: 1 } } });
    return created;
  });
  if (!comment) return NextResponse.json({ error: "Ticket not found." }, { status: 404, headers: privateNoStoreHeaders });
  return NextResponse.json({ comment }, { status: 201, headers: privateNoStoreHeaders });
}

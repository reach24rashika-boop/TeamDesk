import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { canArchiveCustomer, canCreateCustomer } from "@/lib/customer-permissions";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { customerUpdateSchema } from "@/lib/validation/customer";

type RouteContext = { params: Promise<{ customerId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401 });
  const { customerId } = await params;
  const customer = await prisma.customer.findFirst({ where: { id: customerId, organizationId: context.organizationId, archivedAt: null } });
  if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404, headers: privateNoStoreHeaders });
  return NextResponse.json({ customer }, { headers: privateNoStoreHeaders });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401 });
  if (!canCreateCustomer(context.membership.role)) return NextResponse.json({ error: "You do not have permission to update customers." }, { status: 403 });
  const { customerId } = await params;
  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = customerUpdateSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid customer details." }, { status: 400 });
  try {
    const data = {
      ...parsed.data,
      ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
      ...(parsed.data.company !== undefined ? { company: parsed.data.company || null } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
    };
    const result = await prisma.customer.updateMany({ where: { id: customerId, organizationId: context.organizationId, archivedAt: null }, data });
    if (!result.count) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    const customer = await prisma.customer.findFirst({ where: { id: customerId, organizationId: context.organizationId, archivedAt: null } });
    return NextResponse.json({ customer }, { headers: privateNoStoreHeaders });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "A customer with this email already exists in this workspace." }, { status: 409 });
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(_request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401 });
  if (!canArchiveCustomer(context.membership.role)) return NextResponse.json({ error: "Only workspace owners and admins can archive customers." }, { status: 403 });
  const { customerId } = await params;
  const result = await prisma.customer.updateMany({ where: { id: customerId, organizationId: context.organizationId, archivedAt: null }, data: { archivedAt: new Date() } });
  if (!result.count) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  return NextResponse.json({ archived: true }, { headers: privateNoStoreHeaders });
}

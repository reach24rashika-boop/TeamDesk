import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { canCreateCustomer } from "@/lib/customer-permissions";
import { getServerEnv } from "@/lib/env";
import { hasTrustedOrigin, privateNoStoreHeaders, readBoundedJson } from "@/lib/http-security";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { customerInputSchema, customerPageSize, customerSearchSchema } from "@/lib/validation/customer";

export async function GET(request: Request) {
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401 });

  const url = new URL(request.url);
  const parsed = customerSearchSchema.safeParse({ q: url.searchParams.get("q") ?? "", page: url.searchParams.get("page") ?? "1" });
  if (!parsed.success) return NextResponse.json({ error: "Invalid search or page." }, { status: 400 });
  const { q, page } = parsed.data;
  const where: Prisma.CustomerWhereInput = {
    organizationId: context.organizationId,
    archivedAt: null,
    ...(q ? { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { company: { contains: q, mode: "insensitive" } },
    ] } : {}),
  };
  const total = await prisma.customer.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / customerPageSize));
  const effectivePage = Math.min(page, totalPages);
  const customers = await prisma.customer.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (effectivePage - 1) * customerPageSize, take: customerPageSize });
  return NextResponse.json({ customers, total, page: effectivePage, pageSize: customerPageSize, totalPages }, { headers: privateNoStoreHeaders });
}

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request, getServerEnv().BETTER_AUTH_URL)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403, headers: privateNoStoreHeaders });
  const context = await getWorkspaceContext();
  if (!context) return NextResponse.json({ error: "Sign in and select a workspace." }, { status: 401 });
  if (!canCreateCustomer(context.membership.role)) return NextResponse.json({ error: "You do not have permission to create customers." }, { status: 403 });

  const body = await readBoundedJson(request);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: privateNoStoreHeaders });
  const parsed = customerInputSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid customer details." }, { status: 400 });
  try {
    const customer = await prisma.customer.create({
      data: {
        ...parsed.data,
        email: parsed.data.email || null,
        company: parsed.data.company || null,
        phone: parsed.data.phone || null,
        organizationId: context.organizationId,
      },
    });
    return NextResponse.json({ customer }, { status: 201, headers: privateNoStoreHeaders });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "A customer with this email already exists in this workspace." }, { status: 409 });
    throw error;
  }
}

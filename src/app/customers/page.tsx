import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CustomerDirectory } from "@/components/customers/CustomerDirectory";
import { AppHeader } from "@/components/layout/AppHeader";
import { canArchiveCustomer, canCreateCustomer } from "@/lib/customer-permissions";
import { getWorkspaceContext } from "@/lib/workspace-context";
import { customerPageSize, customerSearchSchema } from "@/lib/validation/customer";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Customers" };
type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function CustomersPage({ searchParams }: Props) {
  const context = await getWorkspaceContext();
  if (!context) redirect("/workspaces");
  const params = await searchParams;
  const parsedSearch = customerSearchSchema.safeParse({ q: params.q ?? "", page: params.page ?? "1" });
  const { q, page } = parsedSearch.success ? parsedSearch.data : { q: "", page: 1 };
  const where = {
    organizationId: context.organizationId,
    archivedAt: null,
    ...(q ? { OR: [
      { name: { contains: q, mode: "insensitive" as const } },
      { email: { contains: q, mode: "insensitive" as const } },
      { company: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const total = await prisma.customer.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / customerPageSize));
  const effectivePage = Math.min(page, totalPages);
  const customers = await prisma.customer.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (effectivePage - 1) * customerPageSize, take: customerPageSize });

  return <main className="min-h-screen bg-slate-50 px-5 py-10">
    <section className="mx-auto w-full max-w-4xl">
      <AppHeader active="customers" userName={context.session.user.name} workspaceName={context.membership.organization.name} role={context.membership.role} />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/dashboard" className="text-sm font-medium text-blue-800">← {context.membership.organization.name}</Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight text-slate-900">Customers</h1><p className="mt-1 text-sm text-slate-600">{total} active {total === 1 ? "customer" : "customers"} in this workspace.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">{context.membership.role}</span></div>
        <form action="/customers" className="mt-6 flex gap-2"><label htmlFor="customer-search" className="sr-only">Search customers</label><input id="customer-search" name="q" defaultValue={q} placeholder="Search name, email, or company" maxLength={100} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5" /><button className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Search</button></form>
        <div className="mt-6"><CustomerDirectory customers={customers} canCreate={canCreateCustomer(context.membership.role)} canArchive={canArchiveCustomer(context.membership.role)} /></div>
        {totalPages > 1 ? <nav aria-label="Customer pages" className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-sm"><span className="text-slate-500">Page {effectivePage} of {totalPages}</span><div className="flex gap-2">{effectivePage > 1 ? <Link href={`/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(effectivePage - 1) })}`} className="rounded-lg border border-slate-300 px-3 py-1.5">Previous</Link> : null}{effectivePage < totalPages ? <Link href={`/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(effectivePage + 1) })}`} className="rounded-lg border border-slate-300 px-3 py-1.5">Next</Link> : null}</div></nav> : null}
      </div>
    </section>
  </main>;
}

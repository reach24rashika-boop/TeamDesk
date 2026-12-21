import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { WorkspaceChooser } from "@/components/auth/WorkspaceChooser";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { title: "Your workspaces" };

export default async function WorkspacesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  const active = await auth.api.getFullOrganization({ headers: await headers() });

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <section className="mx-auto w-full max-w-2xl">
        <header className="mb-7 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-[#17324d]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">TD</span>TeamDesk</div>
          <SignOutButton />
        </header>
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <p className="text-sm text-slate-500">Signed in as {session.user.email}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Choose a workspace</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Each workspace has its own team and customer support data.</p>
          <div className="mt-7"><WorkspaceChooser organizations={organizations} activeOrganizationId={active?.id ?? null} /></div>
        </div>
      </section>
    </main>
  );
}

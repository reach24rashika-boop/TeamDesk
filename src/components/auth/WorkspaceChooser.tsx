"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { organizationCreateSchema, slugifyWorkspaceName } from "@/lib/validation/organization";

type Workspace = { id: string; name: string; slug: string; logo?: string | null; createdAt: Date };

export function WorkspaceChooser({ organizations, activeOrganizationId }: { organizations: Workspace[]; activeOrganizationId: string | null }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    const parsed = organizationCreateSchema.safeParse({ name, slug: slugifyWorkspaceName(name) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid workspace name.");
      setBusy(false);
      return;
    }
    try {
      const result = await authClient.organization.create({ name: parsed.data.name, slug: parsed.data.slug, keepCurrentActiveOrganization: false });
      if (result.error || !result.data) { setError(result.error?.message ?? "Could not create workspace."); return; }
      const active = await authClient.organization.setActive({ organizationId: result.data.id });
      if (active.error) { setError(active.error.message ?? "Workspace created, but could not switch to it."); return; }
      router.replace("/dashboard"); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function chooseWorkspace(id: string) {
    setBusy(true); setError("");
    try {
      const result = await authClient.organization.setActive({ organizationId: id });
      if (result.error) { setError(result.error.message ?? "Could not switch workspace."); return; }
      router.replace("/dashboard"); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-6">
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {organizations.length ? <div className="space-y-2">{organizations.map((organization) => <button key={organization.id} disabled={busy} onClick={() => chooseWorkspace(organization.id)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-60"><span><span className="block font-semibold text-slate-900">{organization.name}</span><span className="mt-1 block text-sm text-slate-500">/{organization.slug}</span></span><span className="text-sm font-semibold text-blue-700">{organization.id === activeOrganizationId ? "Current" : "Open"}</span></button>)}</div> : <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5"><h2 className="font-semibold text-slate-900">Create your first workspace</h2><p className="mt-1 text-sm text-slate-600">A workspace keeps your team and customer data together.</p></div>}
    {organizations.length < 5 ? <form onSubmit={createWorkspace} className="space-y-3 border-t border-slate-200 pt-5"><label htmlFor="workspace-name" className="block text-sm font-medium text-slate-700">Create a workspace</label><input id="workspace-name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Northstar Support" className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /><button disabled={busy} className="rounded-lg bg-[#17324d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#234866] disabled:opacity-60">{busy ? "Working…" : "Create workspace"}</button></form> : <p className="text-sm text-slate-500">You reached the workspace limit of 5.</p>}
  </div>;
}

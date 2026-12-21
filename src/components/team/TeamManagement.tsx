"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Member = { id: string; userId: string; role: string; user: { name: string; email: string } };
type Invitation = { id: string; email: string; role: string | null; expiresAt: Date; status: string };
type InvitationRole = "admin" | "agent" | "viewer";

export function TeamManagement({ organizationId, members, invitations, canManage, currentUserId }: { organizationId: string; members: Member[]; invitations: Invitation[]; canManage: boolean; currentUserId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InvitationRole>("agent");
  const [roleEdits, setRoleEdits] = useState<Record<string, string>>({});
  const [createdLink, setCreatedLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setCreatedLink("");
    try {
      const result = await authClient.organization.inviteMember({ email: email.trim().toLowerCase(), role: inviteRole, organizationId, resend: true });
      if (result.error || !result.data) { setError(result.error?.message ?? "Could not create the invitation."); return; }
      setEmail("");
      setCreatedLink(new URL(`/invitations/${encodeURIComponent(result.data.id)}`, window.location.origin).toString());
      setNotice("Invitation created. In local development, copy the link and send it to the invitee yourself.");
      router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function updateRole(member: Member) {
    const role = roleEdits[member.userId] ?? member.role;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/team/members/${encodeURIComponent(member.userId)}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not update this role."); return; }
      setNotice("Member role updated."); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function removeMember(member: Member) {
    if (!window.confirm(`Remove ${member.user.name} from this workspace? Their ticket history will remain, and assigned tickets will become unassigned.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/team/members/${encodeURIComponent(member.userId)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not remove this member."); return; }
      setNotice("Workspace access removed and assigned tickets unassigned."); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function cancelInvitation(invitationId: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await authClient.organization.cancelInvitation({ invitationId });
      if (result.error) { setError(result.error.message ?? "Could not cancel invitation."); return; }
      setNotice("Invitation cancelled."); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(createdLink); setNotice("Invitation link copied."); }
    catch { setError("Could not copy the link. Select and copy it manually."); }
  }

  return <div className="space-y-8">
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {notice ? <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p> : null}
    {createdLink ? <div className="rounded-lg border border-blue-200 bg-blue-50 p-3"><label htmlFor="invite-link" className="block text-xs font-semibold text-blue-900">Invitation link</label><div className="mt-2 flex gap-2"><input id="invite-link" readOnly value={createdLink} className="min-w-0 flex-1 rounded border border-blue-200 bg-white px-2 py-1.5 text-xs" /><button type="button" onClick={copyLink} className="rounded bg-white px-3 py-1.5 text-xs font-semibold text-blue-900">Copy</button></div></div> : null}
    {canManage ? <form onSubmit={invite} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><h2 className="font-semibold text-slate-900">Invite a teammate</h2><p className="mt-1 text-sm text-slate-600">Invitations expire after 48 hours. Production sends an email; local development shows a copyable link.</p><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_170px_auto]"><label className="text-sm font-medium text-slate-700">Email<input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label><label className="text-sm font-medium text-slate-700">Role<select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as InvitationRole)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">{["admin", "agent", "viewer"].map((role) => <option key={role} value={role}>{role}</option>)}</select></label><button disabled={busy} className="self-end rounded-lg bg-[#17324d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Invite</button></div></form> : null}

    <section><h2 className="text-lg font-bold text-slate-900">Members <span className="ml-1 text-sm font-normal text-slate-500">{members.length}</span></h2><ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">{members.map((member) => <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold text-slate-900">{member.user.name}{member.userId === currentUserId ? " (you)" : ""}</p><p className="mt-0.5 text-sm text-slate-600">{member.user.email}</p></div><div className="flex items-center gap-2">{canManage && member.role !== "owner" && member.userId !== currentUserId ? <><label className="sr-only" htmlFor={`role-${member.id}`}>Role for {member.user.name}</label><select id={`role-${member.id}`} value={roleEdits[member.userId] ?? member.role} onChange={(event) => setRoleEdits((previous) => ({ ...previous, [member.userId]: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{["admin", "agent", "viewer"].map((role) => <option key={role} value={role}>{role}</option>)}</select><button disabled={busy || (roleEdits[member.userId] ?? member.role) === member.role} onClick={() => updateRole(member)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Save</button><button disabled={busy} onClick={() => removeMember(member)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700">Remove</button></> : <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">{member.role}</span>}</div></li>)}</ul></section>

    <section><h2 className="text-lg font-bold text-slate-900">Pending invitations</h2>{invitations.length ? <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">{invitations.map((invitation) => <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold text-slate-900">{invitation.email}</p><p className="mt-0.5 text-sm capitalize text-slate-600">{invitation.role ?? "member"} · expires {new Date(invitation.expiresAt).toLocaleDateString("en-US", { timeZone: "UTC" })} UTC</p></div>{canManage ? <button disabled={busy} onClick={() => cancelInvitation(invitation.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">Cancel</button> : null}</li>)}</ul> : <p className="mt-2 text-sm text-slate-600">No pending invitations.</p>}</section>
  </div>;
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type InvitationInfo = { email: string; role: string; organizationName: string; expiresAt: string | Date };

export function InvitationAccept({ invitationId, signedInEmail }: { invitationId: string; signedInEmail: string }) {
  const router = useRouter();
  const [invitation, setInvitation] = useState<InvitationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void authClient.organization.getInvitation({ query: { id: invitationId } }).then((result) => {
      if (!active) return;
      if (result.error || !result.data) setError(result.error?.message ?? "This invitation is unavailable.");
      else setInvitation(result.data);
    }).catch(() => { if (active) setError("Could not load this invitation."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [invitationId]);

  async function accept() {
    setBusy(true); setError("");
    try {
      const result = await authClient.organization.acceptInvitation({ invitationId });
      if (result.error) { setError(result.error.message ?? "Could not accept this invitation."); return; }
      router.replace("/workspaces"); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  return <div className="mt-6">
    {loading ? <p className="text-sm text-slate-600">Loading invitation…</p> : null}
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {invitation ? <><p className="text-sm text-slate-600">Signed in as <strong>{signedInEmail}</strong>.</p><p className="mt-3 leading-6 text-slate-700">You were invited to join <strong>{invitation.organizationName}</strong> as <strong className="capitalize">{invitation.role}</strong>. The invitation is for <strong>{invitation.email}</strong>.</p>{signedInEmail.toLowerCase() !== invitation.email.toLowerCase() ? <p role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Sign in with the invited email address to accept.</p> : <button type="button" onClick={accept} disabled={busy} className="mt-5 rounded-lg bg-[#17324d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Accepting…" : "Accept invitation"}</button>}</> : null}
  </div>;
}

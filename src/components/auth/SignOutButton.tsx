"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) { setError("Could not sign out. Please try again."); return; }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="flex items-center gap-2">{error ? <span role="alert" className="text-xs text-red-700">{error}</span> : null}<button type="button" onClick={signOut} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60">{busy ? "Signing out…" : "Sign out"}</button></div>;
}

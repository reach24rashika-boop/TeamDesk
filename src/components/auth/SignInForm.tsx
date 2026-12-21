"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

export function SignInForm({ callbackURL = "/workspaces" }: { callbackURL?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = mode === "sign-in"
        ? await authClient.signIn.email({ email, password, callbackURL })
        : await authClient.signUp.email({ name, email, password, callbackURL });
      if (result.error) {
        setError(result.error.message ?? "Unable to complete this request.");
        return;
      }
      if (mode === "sign-up" && !result.data?.token) {
        setNotice("Account created. Check your email for a verification link, then sign in.");
        setMode("sign-in");
        return;
      }
      router.replace("/workspaces");
      router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode((current) => current === "sign-in" ? "sign-up" : "sign-in");
    setError("");
    setNotice("");
  }

  return (
    <div>
      <form className="space-y-4" onSubmit={submit}>
        {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
        {notice ? <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p> : null}
        {mode === "sign-up" ? <div><label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Name</label><input id="name" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></div> : null}
        <div><label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label><input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></div>
        <div><label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label><input id="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /><p className="mt-1 text-xs text-slate-500">Use at least 12 characters.</p></div>
        <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#17324d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#234866] disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}</button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">{mode === "sign-in" ? "New to TeamDesk?" : "Already have an account?"} <button type="button" onClick={switchMode} className="font-semibold text-blue-700 underline underline-offset-2">{mode === "sign-in" ? "Create account" : "Sign in"}</button></p>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Customer = { id: string; name: string; email: string | null; company: string | null; phone: string | null; createdAt: Date };

export function CustomerDirectory({ customers, canCreate, canArchive }: { customers: Customer[]; canCreate: boolean; canArchive: boolean }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>, customerId?: string) {
    event.preventDefault(); setError("");
    try {
      const response = await fetch(customerId ? `/api/customers/${customerId}` : "/api/customers", {
        method: customerId ? "PATCH" : "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, company, phone }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not save customer."); return; }
      setName(""); setEmail(""); setCompany(""); setPhone(""); setEditing(null);
      startTransition(() => router.refresh());
    } catch {
      setError("A network error occurred. Please try again.");
    }
  }

  async function archive(customerId: string) {
    if (!window.confirm("Archive this customer? They will be hidden from the active directory.")) return;
    setError("");
    try {
      const response = await fetch(`/api/customers/${customerId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not archive customer."); return; }
      startTransition(() => router.refresh());
    } catch {
      setError("A network error occurred. Please try again.");
    }
  }

  return <div className="space-y-6">
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {canCreate ? <form onSubmit={(event) => submit(event)} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h2 className="font-semibold text-slate-900">Add a customer</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Name<input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Email<input type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Company<input maxLength={120} value={company} onChange={(event) => setCompany(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
      </div>
      <button disabled={busy} className="mt-4 rounded-lg bg-[#17324d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Add customer</button>
    </form> : null}
    {customers.length ? <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">{customers.map((customer) => <li key={customer.id} className="p-4">
      {editing === customer.id ? <form onSubmit={(event) => submit(event, customer.id)} className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Name<input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Email<input type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Company<input maxLength={120} value={company} onChange={(event) => setCompany(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Phone<input maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        <div className="flex gap-2 sm:col-span-2"><button className="rounded-lg bg-[#17324d] px-3 py-2 text-sm font-semibold text-white">Save changes</button><button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Cancel</button></div>
      </form> : <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{customer.name}</h3><p className="mt-1 text-sm text-slate-600">{[customer.company, customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details yet"}</p></div><div className="flex gap-2">{canCreate ? <button onClick={() => { setName(customer.name); setEmail(customer.email ?? ""); setCompany(customer.company ?? ""); setPhone(customer.phone ?? ""); setEditing(customer.id); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Edit</button> : null}{canArchive ? <button onClick={() => archive(customer.id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50">Archive</button> : null}</div></div>}
    </li>)}</ul> : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center"><h2 className="font-semibold text-slate-900">No customers found</h2><p className="mt-1 text-sm text-slate-600">Add your first customer or adjust your search.</p></div>}
  </div>;
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/format-date";

type CustomerOption = { id: string; name: string; company: string | null };
type MemberOption = { userId: string; user: { name: string } };
type Ticket = { id: string; number: number; title: string; status: string; priority: string; updatedAt: Date; customer: CustomerOption; assignee: { user: { name: string } } | null };

export function TicketDirectory({ tickets, customers, members, canCreate }: { tickets: Ticket[]; customers: CustomerOption[]; members: MemberOption[]; canCreate: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/tickets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, description, customerId, priority, assigneeId: assigneeId || null }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not create ticket."); return; }
      router.push(`/tickets/${data.ticket.id}`); router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally { setBusy(false); }
  }

  return <div className="space-y-6">
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {canCreate ? <form onSubmit={createTicket} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h2 className="font-semibold text-slate-900">Create a ticket</h2>
      {customers.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Customer<select required value={customerId} onChange={(event) => setCustomerId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select a customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.company ? ` · ${customer.company}` : ""}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Priority<select value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">{["LOW", "NORMAL", "HIGH", "URGENT"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Title<input required minLength={3} maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Description<textarea required maxLength={5000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Assign to<select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Unassigned</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name}</option>)}</select></label>
      </div> : <p className="mt-2 text-sm text-slate-600">Create a customer before opening a ticket.</p>}
      <button disabled={busy || !customers.length} className="mt-4 rounded-lg bg-[#17324d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Creating…" : "Create ticket"}</button>
    </form> : null}
    {tickets.length ? <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">{tickets.map((ticket) => <li key={ticket.id}><Link href={`/tickets/${ticket.id}`} className="block p-4 hover:bg-slate-50"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-blue-800">TD-{String(ticket.number).padStart(4, "0")} · {ticket.customer.name}</p><h3 className="mt-1 font-semibold text-slate-900">{ticket.title}</h3><p className="mt-1 text-sm text-slate-600">{ticket.assignee ? `Assigned to ${ticket.assignee.user.name}` : "Unassigned"} · Updated {formatDateTime(ticket.updatedAt)}</p></div><div className="flex gap-2 text-xs font-semibold"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{ticket.status.replaceAll("_", " ")}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-800">{ticket.priority}</span></div></div></Link></li>)}</ul> : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center"><h2 className="font-semibold text-slate-900">No tickets found</h2><p className="mt-1 text-sm text-slate-600">Open a ticket for a customer or adjust your filters.</p></div>}
  </div>;
}

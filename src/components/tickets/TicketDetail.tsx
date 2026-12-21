"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/format-date";

type MemberOption = { userId: string; user: { name: string } };
type Ticket = {
  id: string; number: number; title: string; description: string; status: string; priority: string; version: number; resolvedAt: Date | null; updatedAt: Date;
  customer: { id: string; name: string; company: string | null; email: string | null };
  creator: { id: string; name: string };
  assignee: { user: { id: string; name: string } } | null;
  comments: { id: string; body: string; createdAt: Date; author: { id: string; name: string } }[];
  activities: { id: string; action: string; summary: string; createdAt: Date; actor: { id: string; name: string } }[];
};

export function TicketDetail({ ticket, members, canEdit, canComment }: { ticket: Ticket; members: MemberOption[]; canEdit: boolean; canComment: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description);
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [assigneeId, setAssigneeId] = useState(ticket.assignee?.user.id ?? "");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function updateTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`/api/tickets/${ticket.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ version: ticket.version, title, description, status, priority, assigneeId: assigneeId || null }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not update ticket."); return; }
      router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  async function addComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`/api/tickets/${ticket.id}/comments`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: comment }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Could not add comment."); return; }
      setComment(""); router.refresh();
    } catch { setError("A network error occurred. Please try again."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-6">
    {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    {canEdit ? <form onSubmit={updateTicket} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h2 className="font-semibold text-slate-900">Ticket details <span className="ml-1 text-xs font-normal text-slate-500">Version {ticket.version}</span></h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Title<input required minLength={3} maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Description<textarea required maxLength={5000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-medium text-slate-700">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">{["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Priority<select value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">{["LOW", "NORMAL", "HIGH", "URGENT"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Assignee<select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Unassigned</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name}</option>)}</select></label>
      </div>
      <button disabled={busy} className="mt-4 rounded-lg bg-[#17324d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save ticket"}</button>
    </form> : <div className="rounded-xl border border-slate-200 p-4"><p className="text-sm font-semibold text-slate-700">{ticket.status.replaceAll("_", " ")} · {ticket.priority}</p><h2 className="mt-2 font-semibold text-slate-900">{ticket.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{ticket.description}</p></div>}
    <section aria-labelledby="comments-heading"><h2 id="comments-heading" className="text-lg font-bold text-slate-900">Comments</h2><ul className="mt-3 space-y-3">{ticket.comments.map((item) => <li key={item.id} className="rounded-xl border border-slate-200 p-4"><div className="flex justify-between gap-3"><span className="text-sm font-semibold text-slate-900">{item.author.name}</span><time className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</time></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.body}</p></li>)}</ul>{!ticket.comments.length ? <p className="mt-2 text-sm text-slate-500">No comments yet.</p> : null}
      {canComment ? <form onSubmit={addComment} className="mt-4"><label htmlFor="ticket-comment" className="block text-sm font-medium text-slate-700">Add a comment</label><textarea id="ticket-comment" required maxLength={5000} rows={3} value={comment} onChange={(event) => setComment(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /><button disabled={busy} className="mt-2 rounded-lg bg-[#17324d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Add comment</button></form> : null}
    </section>
    <section aria-labelledby="activity-heading"><h2 id="activity-heading" className="text-lg font-bold text-slate-900">Activity history</h2><ol className="mt-3 space-y-3 border-l border-slate-200 pl-4">{ticket.activities.map((event) => <li key={event.id} className="relative"><span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-blue-500" /><p className="text-sm text-slate-800"><span className="font-semibold">{event.actor.name}</span> {event.summary.toLowerCase()}</p><time className="text-xs text-slate-500">{formatDateTime(event.createdAt)}</time></li>)}</ol></section>
  </div>;
}

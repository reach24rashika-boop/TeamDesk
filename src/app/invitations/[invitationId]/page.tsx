import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { InvitationAccept } from "@/components/team/InvitationAccept";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { title: "Accept invitation" };
type Props = { params: Promise<{ invitationId: string }> };

export default async function InvitationPage({ params }: Props) {
  const { invitationId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/sign-in?callbackURL=${encodeURIComponent(`/invitations/${invitationId}`)}`);

  return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12"><section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9"><div className="flex items-center gap-2 text-sm font-bold text-[#17324d]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">TD</span>TeamDesk</div><h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">Workspace invitation</h1><InvitationAccept invitationId={invitationId} signedInEmail={session.user.email} /></section></main>;
}

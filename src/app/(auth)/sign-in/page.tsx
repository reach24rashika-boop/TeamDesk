import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ callbackURL?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const params = await searchParams;
  const callbackURL = params.callbackURL && params.callbackURL.startsWith("/") && !params.callbackURL.startsWith("//") && !params.callbackURL.includes("\\") ? params.callbackURL : "/workspaces";
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-7">
          <div className="flex items-center gap-2 text-sm font-bold text-[#17324d]"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">TD</span>TeamDesk</div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">Sign in or create an account</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Your workspaces and support data stay separate from other organizations.</p>
        </div>
        <SignInForm callbackURL={callbackURL} />
      </section>
    </main>
  );
}

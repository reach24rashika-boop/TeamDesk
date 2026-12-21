import Link from "next/link";
import { SignOutButton } from "@/components/auth/SignOutButton";

type Section = "overview" | "customers" | "tickets" | "team";

const navigation: { label: string; href: string; section: Section }[] = [
  { label: "Overview", href: "/dashboard", section: "overview" },
  { label: "Customers", href: "/customers", section: "customers" },
  { label: "Tickets", href: "/tickets", section: "tickets" },
  { label: "Team", href: "/settings/team", section: "team" },
];

export function AppHeader({ active, userName, workspaceName, role }: { active: Section; userName: string; workspaceName: string; role: string }) {
  const initials = userName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U";

  return <header className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-5">
      <Link href="/dashboard" aria-label="TeamDesk overview" className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#17324d]">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-xs font-extrabold text-white shadow-sm">TD</span>
        <span>TeamDesk</span>
      </Link>

      <nav aria-label="Main navigation" className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto border-t border-slate-100 pt-2 sm:order-none sm:mx-0 sm:w-auto sm:border-0 sm:pt-0">
        {navigation.map((item) => {
          const selected = item.section === active;
          return <Link key={item.section} href={item.href} aria-current={selected ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${selected ? "bg-blue-50 text-blue-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
            {item.label}
          </Link>;
        })}
      </nav>

      <div className="ml-auto flex min-w-0 items-center gap-2 sm:ml-0 sm:gap-3">
        <div className="hidden min-w-0 text-right md:block">
          <p className="max-w-40 truncate text-xs font-semibold text-slate-800">{workspaceName}</p>
          <p className="mt-0.5 text-[11px] capitalize text-slate-500">{role}</p>
        </div>
        <Link href="/workspaces" aria-label="Switch workspace" title="Switch workspace" className="hidden rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:inline-flex">Switch workspace</Link>
        <span aria-label={`Signed in as ${userName}`} title={userName} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">{initials}</span>
        <SignOutButton />
      </div>
    </div>
    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-xs sm:px-5 md:hidden">
      <span className="truncate font-semibold text-slate-700">{workspaceName}</span>
      <span className="ml-3 shrink-0 capitalize text-slate-500">{role}</span>
    </div>
  </header>;
}

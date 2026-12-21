import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto grid min-h-screen max-w-xl place-content-center px-6 text-center"><p className="text-sm font-semibold text-blue-700">404</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1><p className="mt-3 text-slate-600">That TeamDesk page does not exist.</p><Link href="/" className="mt-6 font-semibold text-blue-700 underline underline-offset-4">Return to TeamDesk</Link></main>;
}

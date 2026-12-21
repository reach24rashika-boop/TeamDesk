import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TeamDesk | Customer support workspace", template: "%s | TeamDesk" },
  description: "A secure, organization-scoped workspace for customer support teams.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

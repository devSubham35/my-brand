import { Plus_Jakarta_Sans } from "next/font/google";

import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";

const adminFont = Plus_Jakarta_Sans({
  variable: "--font-admin",
  subsets: ["latin"],
});

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminThemeProvider fontVariableClass={adminFont.variable}>{children}</AdminThemeProvider>;
}

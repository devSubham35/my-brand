import type { Metadata } from "next";
import { Archivo_Black, Manrope } from "next/font/google";

import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "@/components/ui/sonner";
import { getSiteUrl } from "@/lib/site-url";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

const archivoBlack = Archivo_Black({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "BROS MAKHANA — SNACK LIKE A BRO.",
    template: "%s | BROS MAKHANA",
  },
  description:
    "Meet BROS MAKHANA, a bold modern Indian snack brand. SNACK LIKE A BRO.",
  applicationName: "BROS MAKHANA",
  openGraph: {
    type: "website",
    siteName: "BROS MAKHANA",
    title: "BROS MAKHANA — SNACK LIKE A BRO.",
    description: "A bold modern Indian makhana brand getting ready for launch.",
    images: [{ url: "/brand/bros-makhana-social.png", width: 1254, height: 1254, alt: "BROS MAKHANA — SNACK LIKE A BRO." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BROS MAKHANA — SNACK LIKE A BRO.",
    description: "A bold modern Indian makhana brand getting ready for launch.",
    images: ["/brand/bros-makhana-social.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} ${archivoBlack.variable}`}>
        <QueryProvider>{children}</QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}

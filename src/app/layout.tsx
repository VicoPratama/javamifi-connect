import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { themeScript } from "@/components/layout/theme-script";
import { appUrl } from "@/config/env";
import "./globals.css";

/**
 * M PLUS Rounded 1c, a rounded face close to the lettering JavaMifi uses.
 * Only the Latin files are kept here: next/font/google would preload over 300 Japanese ones (3 MB).
 */
const rounded = localFont({
  src: [
    { path: "./fonts/m-plus-rounded-latin-400.woff2", weight: "400" },
    { path: "./fonts/m-plus-rounded-latin-700.woff2", weight: "700" },
    { path: "./fonts/m-plus-rounded-latin-800.woff2", weight: "800" },
  ],
  variable: "--font-rounded",
});
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "JavaMifi Connect | Travel eSIM, Pocket WiFi and Travel SIM", template: "%s | JavaMifi Connect" },
  description: "Compare travel eSIM, Pocket WiFi and Travel SIM plans by destination, then order and track them in one place.",
  openGraph: { type: "website", siteName: "JavaMifi Connect", images: ["/images/japan.webp"] },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0e1829" }],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${rounded.variable} ${instrument.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-dvh flex-col">
        {children}
        <Toaster position="bottom-right" toastOptions={{ style: { background: "var(--surface)", color: "var(--fg)", border: "1px solid var(--line-strong)", fontFamily: "var(--font-sans)" } }} />
      </body>
    </html>
  );
}

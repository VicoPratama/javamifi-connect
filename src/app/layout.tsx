import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Plus_Jakarta_Sans, Red_Hat_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { themeScript } from "@/components/layout/theme-script";
import { appUrl } from "@/config/env";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-jakarta" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const redhat = Red_Hat_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-redhat" });

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "JavaMifi Connect | Travel eSIM, Pocket WiFi and Travel SIM", template: "%s | JavaMifi Connect" },
  description: "Compare travel eSIM, Pocket WiFi and Travel SIM plans by destination, then order and track them in one place.",
  openGraph: { type: "website", siteName: "JavaMifi Connect", images: ["/images/japan.webp"] },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#101b2d" }],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${instrument.variable} ${redhat.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-dvh flex-col">
        {children}
        <Toaster position="bottom-right" toastOptions={{ style: { background: "var(--surface)", color: "var(--fg)", border: "1px solid var(--line-strong)", fontFamily: "var(--font-sans)" } }} />
      </body>
    </html>
  );
}

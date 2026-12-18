import type { Metadata } from "next";
import { ReactNode } from "react";
import { Space_Grotesk, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { ToastHost } from "@/components/ui";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-grotesk" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono2" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "BillForge — Invoicing & usage billing",
  description: "Subscriptions, usage metering and invoicing for software businesses. Flat, per-seat and metered pricing in one ledger.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${plexMono.variable} ${inter.variable}`}>
      <body>
        <StoreProvider>{children}</StoreProvider>
        <ToastHost />
      </body>
    </html>
  );
}

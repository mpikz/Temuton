import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Footer } from "@/components/Footer";
import { LogoAtas } from "@/components/LogoTemuton";
import { Melebar } from "@/components/Melebar";
import { MenuSamping } from "@/components/menu/MenuSamping";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Temuton", template: "%s · Temuton" },
  description: "Katalog film dan serial: temukan di mana menontonnya secara legal di Indonesia.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#000000" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-kartu focus:bg-teks focus:px-4 focus:py-2 focus:text-aksi focus:text-latar"
        >
          Lewati ke konten
        </a>
        <MenuSamping />
        <Melebar />
        <LogoAtas />
        <main id="konten" className="min-h-dvh md:pl-(--lebar-menu)">
          {children}
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}

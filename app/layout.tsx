import type { Metadata } from "next";
import { Inter_Tight, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "./site";
import { Header } from "@/components/layout/Header";
import { MobileNav, Toaster } from "@/components/layout/Chrome";
import { Footer } from "@/components/layout/Footer";

const noto = Noto_Sans_KR({ variable: "--font-noto", weight: ["400", "500", "700"], subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-inter-tight", weight: ["500", "600", "700"], subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION, locale: "ko_KR", type: "website" },
  twitter: { card: "summary" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} ${interTight.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav />
        <Toaster />
      </body>
    </html>
  );
}

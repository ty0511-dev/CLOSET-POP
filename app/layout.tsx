import type { Metadata } from "next";
import { Fredoka, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "./site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { Toaster } from "@/components/layout/Toaster";
import { HeadScripts } from "@/components/layout/HeadScripts";
import { ChatWidget } from "@/components/support/ChatWidget";

const noto = Noto_Sans_KR({
  variable: "--font-noto",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "CAPSULE POP",
  // canonical은 페이지마다 지정한다 (여기서 "/"로 두면 로그인·404 등도 홈을 가리키게 됨)
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "CAPSULE POP",
    locale: "ko_KR",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  verification: {
    other: {
      "naver-site-verification": "38b926eb26088bfa2d5c96efdd85b49e73e4c1db",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} ${fredoka.variable} h-full antialiased`}>
      <head>
        <HeadScripts />
      </head>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1 pb-20 lg:pb-0">{children}</main>
        <Footer />
        <MobileNav />
        <Toaster />
        <ChatWidget />
      </body>
    </html>
  );
}

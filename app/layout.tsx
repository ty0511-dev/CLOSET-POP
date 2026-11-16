import type { Metadata } from "next";
import { Fredoka, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SITE_TITLE, SITE_URL } from "./site";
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
  applicationName: "CAPSULE POP",
  // canonical·description·og 제목/설명/주소는 공개 페이지마다 lib/seo.ts의 pageMetadata로 지정한다.
  // 여기에 두면 로그인·마이페이지·404 등 noindex 페이지가 홈과 같은 설명과 og:url("/")을 물려받아 메타데이터가 중복된다.
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
  openGraph: {
    siteName: "CAPSULE POP",
    locale: "ko_KR",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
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

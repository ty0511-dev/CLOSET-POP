import type { Metadata, Viewport } from "next";
import { Inter_Tight, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_TITLE, SITE_URL } from "./site";
import { OG_IMAGE } from "@/lib/seo";
import { Header } from "@/components/layout/Header";
import { MobileNav, Toaster } from "@/components/layout/Chrome";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/support/ChatWidget";
import { HeadScripts } from "@/components/layout/HeadScripts";

const noto = Noto_Sans_KR({ variable: "--font-noto", weight: ["400", "500", "700"], subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-inter-tight", weight: ["500", "600", "700"], subsets: ["latin"], display: "swap" });

// 기본값 — 공개 페이지는 lib/seo.ts의 pageMetadata로 제목·설명·canonical·OG를 따로 정한다.
// canonical은 여기 두지 않는다 (모든 페이지가 홈을 canonical로 물려받는 것을 막기 위해)
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: { siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION, locale: "ko_KR", type: "website", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [OG_IMAGE.url] },
  appleWebApp: { title: SITE_NAME, statusBarStyle: "default" },
  // 사이트 소유 확인 (네이버 서치어드바이저 — 도메인 소유 확인용이라 그대로 유지)
  verification: { other: { "naver-site-verification": "38b926eb26088bfa2d5c96efdd85b49e73e4c1db" } },
};

export const viewport: Viewport = { themeColor: "#111111" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} ${interTight.variable} h-full antialiased`}>
      <head>
        <HeadScripts />
      </head>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav />
        <ChatWidget />
        <Toaster />
      </body>
    </html>
  );
}

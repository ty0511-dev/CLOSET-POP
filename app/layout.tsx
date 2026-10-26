import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
//수정
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "운명서재 運命書齋 — 운명을 읽는 가장 트렌디한 시선",
  description:
    "생년월일시에 담긴 당신의 사주팔자, 1초 만에 팩폭 진단서로 확인하세요.",
  verification: {
    other: {
      "naver-site-verification": "38b926eb26088bfa2d5c96efdd85b49e73e4c1db",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

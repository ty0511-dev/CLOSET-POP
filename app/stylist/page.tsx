import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { StylistView } from "@/components/stylist/StylistView";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = { title: "AI 스타일리스트 — AI CLOSET", robots: { index: false } };

export default async function StylistPage() {
  await connection(); // AI 키 연결 여부를 요청 시점에 확인
  return (
    <RequireLogin feature="AI 스타일리스트">
      <Suspense>
        <StylistView aiReady={isAiConfigured()} />
      </Suspense>
    </RequireLogin>
  );
}

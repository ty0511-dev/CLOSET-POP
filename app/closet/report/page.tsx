import type { Metadata } from "next";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ClosetReport } from "@/components/closet/ClosetReport";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = { title: "옷장 분석 — AI CLOSET", robots: { index: false } };

export default async function ClosetReportPage() {
  await connection(); // AI 키 연결 여부를 요청 시점에 확인
  return (
    <RequireLogin feature="옷장 분석">
      <ClosetReport aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}

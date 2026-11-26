import type { Metadata } from "next";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { TravelHome } from "@/components/travel/TravelHome";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = { title: "여행 코디 — AI CLOSET", robots: { index: false } };

export default async function TravelPage() {
  await connection(); // AI 키 연결 여부를 요청 시점에 확인
  return (
    <RequireLogin feature="여행 코디">
      <TravelHome aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}

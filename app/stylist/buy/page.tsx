import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { BuyAssistant } from "@/components/stylist/BuyAssistant";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = privateMetadata("살까 말까");

export default async function BuyPage() {
  await connection(); // AI 키 연결 여부를 요청 시점에 확인
  return (
    <RequireLogin feature="살까 말까 도우미">
      <BuyAssistant aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}

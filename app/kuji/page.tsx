import type { Metadata } from "next";
import { connection } from "next/server";
import { KujiList } from "@/components/kuji/KujiList";
import { fetchKujis } from "@/lib/kuji-server";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "쿠지 — 등급제 랜덤 경품 추첨 체험 | CAPSULE POP",
  description: "A상부터 E상까지 꽝 없는 등급제 쿠지를 테스트 결제로 체험해 보세요. 남은 수량 기준 확률과 라스트원상을 확인할 수 있어요. 실제 금액은 청구되지 않아요.",
  path: "/kuji",
});

export default async function KujiPage() {
  await connection(); // 남은 티켓 수가 계속 바뀌므로 요청마다 새로 그린다
  const kujis = await fetchKujis();
  return <KujiList kujis={kujis} />;
}

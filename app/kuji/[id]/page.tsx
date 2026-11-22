import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KujiDetail } from "@/components/kuji/KujiDetail";
import { isKakaoPayConfigured } from "@/lib/kakaopay";
import { fetchKuji } from "@/lib/kuji-server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/kuji/[id]">): Promise<Metadata> {
  const { id } = await params;
  const k = await fetchKuji(id);
  if (!k) return { title: "쿠지 — CAPSULE POP", robots: { index: false } };
  return pageMetadata({
    title: `${k.name} — CAPSULE POP 쿠지`,
    description: `${k.description} 등급별 경품과 남은 수량 기준 확률을 확인하고 테스트 결제로 추첨을 체험해 보세요.`,
    path: `/kuji/${k.id}`,
    type: "article",
  });
}

export default async function KujiDetailPage({ params }: PageProps<"/kuji/[id]">) {
  const { id } = await params;
  const k = await fetchKuji(id);
  if (!k) notFound();
  return (
    <Suspense>
      <KujiDetail k={k} payReady={isKakaoPayConfigured} />
    </Suspense>
  );
}

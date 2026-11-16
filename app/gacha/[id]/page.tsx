import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GachaDetail } from "@/components/shop/GachaDetail";
import { isKakaoPayConfigured } from "@/lib/kakaopay";
import { brandById } from "@/lib/catalog";
import { fetchMachine } from "@/lib/machines-server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/gacha/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = await fetchMachine(id);
  if (!m || m.type !== "gacha") return { title: "가챠샵 — CAPSULE POP", robots: { index: false } };
  const brand = brandById(m.brandId)?.name;
  return pageMetadata({
    title: `${m.name} 가챠 — ${brand ? `${brand} | ` : ""}CAPSULE POP`,
    description: `${m.description} 라인업과 남은 수량에 따른 확률을 확인하고, 카카오페이 테스트 결제로 온라인 랜덤 뽑기를 체험해 보세요.`,
    path: `/gacha/${m.id}`,
    type: "article",
  });
}

export default async function GachaDetailPage({ params }: PageProps<"/gacha/[id]">) {
  const { id } = await params;
  const m = await fetchMachine(id);
  if (!m || m.type !== "gacha") notFound();
  return (
    <Suspense>
      <GachaDetail m={m} payReady={isKakaoPayConfigured} />
    </Suspense>
  );
}

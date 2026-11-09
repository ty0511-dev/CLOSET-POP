import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GachaDetail } from "@/components/shop/GachaDetail";
import { isKakaoPayConfigured } from "@/lib/kakaopay";
import { fetchMachine } from "@/lib/machines-server";

export async function generateMetadata({ params }: PageProps<"/gacha/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = await fetchMachine(id);
  if (!m || m.type !== "gacha") return { title: "가챠샵 — CAPSULE POP" };
  return { title: `${m.name} — CAPSULE POP`, description: m.description, alternates: { canonical: `/gacha/${m.id}` } };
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

import type { Metadata } from "next";
import { TradeDetail } from "@/components/market/TradeDetail";

export const metadata: Metadata = {
  title: "교환글 — CAPSULE POP 교환마켓",
  robots: { index: false },
};

export default async function MarketDetailPage({ params }: PageProps<"/market/[id]">) {
  const { id } = await params;
  return <TradeDetail id={id} />;
}

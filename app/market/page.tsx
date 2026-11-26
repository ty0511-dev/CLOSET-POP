import type { Metadata } from "next";
import { MarketHome } from "@/components/market/MarketHome";

export const metadata: Metadata = {
  title: "중고마켓 — AI CLOSET",
  description: "옷장에서 잠자는 옷을 팔고, 다른 사람의 옷을 득템하세요. AI CLOSET 중고마켓.",
};

export default function MarketPage() {
  return <MarketHome />;
}
